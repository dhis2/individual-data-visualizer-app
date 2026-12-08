import { api } from '@api/api'
import { parseEngineError, type EngineError } from '@api/parse-engine-error'
import {
    useAppDispatch,
    useAppSelector,
    useCurrentUser,
    useStableCallback,
} from '@hooks'
import { logger } from '@modules/logger'
import {
    addDimensionListLoadingState,
    getFilter,
    getSearchTerm,
    removeDimensionListLoadingState,
    setDimensionListLoadError,
    setDimensionListLoadStart,
    setDimensionListLoadSuccess,
} from '@store/dimensions-selection-slice'
import type {
    DimensionListKey,
    DimensionMetadataItem,
    DimensionType,
} from '@types'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useIsMounted } from 'usehooks-ts'
import { defaultTransformer, type Transformer } from './default-transformer'
import {
    computeIsDisabledByFilter,
    filterDimensions,
    isFetchEnabledByFilter,
} from './filter-helpers'
import {
    buildQuery,
    getRequestedDimensionTypes,
    type DimensionListBaseQuery,
} from './query-helpers'
import { useIsDelayedFetchingMore } from './use-delayed-is-fetching-more'
import { useListFetchState } from './use-list-fetch-state'

export type UseDimensionListOptions = {
    dimensionListKey?: DimensionListKey
    fixedDimensions?: DimensionMetadataItem[]
    baseQuery?: DimensionListBaseQuery
    dimensionTypes?: readonly DimensionType[]
    transformer?: Transformer
}

export type UseDimensionListResult = {
    dimensions: DimensionMetadataItem[]
    isLoading: boolean
    isFetchingMore: boolean
    error?: EngineError
    hasMore: boolean
    hasNoData: boolean
    loadMore: () => void
    isDisabledByFilter: boolean
    resolvedSearchTerm: string
}

const DEFAULT_FIXED_DIMENSIONS: DimensionMetadataItem[] = []

export const useDimensionList = ({
    dimensionListKey,
    fixedDimensions = DEFAULT_FIXED_DIMENSIONS,
    baseQuery,
    dimensionTypes,
    transformer = defaultTransformer,
}: UseDimensionListOptions): UseDimensionListResult => {
    const appDispatch = useAppDispatch()
    const { displayNameProperty } = useCurrentUser().settings
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const { fetchState, onFetchStart, onFetchSuccess, onFetchError } =
        useListFetchState()
    const isMounted = useIsMounted()
    const {
        isDelayedFetchingMore,
        startDelayedFetchingMore,
        completeDelayedFetchingMore,
    } = useIsDelayedFetchingMore()
    const isInAsyncMode = useMemo(
        () =>
            Boolean(
                dimensionListKey &&
                baseQuery &&
                isFetchEnabledByFilter(dimensionTypes, filter)
            ),
        [dimensionListKey, baseQuery, dimensionTypes, filter]
    )
    const requestedDimensionTypes = useMemo(
        () => getRequestedDimensionTypes(dimensionTypes, filter),
        [dimensionTypes, filter]
    )
    const requestedDimensionTypesKey = requestedDimensionTypes?.join(',') ?? ''
    const lastFirstPageRequestRef = useRef<{
        searchTerm: string
        dimensionTypes: string
    } | null>(null)
    const [resolvedSearchTerm, setResolvedSearchTerm] = useState<string>(() =>
        isInAsyncMode ? '' : searchTerm
    )
    // Combine and filter dimensions
    const dimensions = useMemo(() => {
        const filteredInitial = filterDimensions(
            fixedDimensions,
            resolvedSearchTerm,
            filter
        )
        // Fetched dimensions are filtered server-side but need client-side filter
        const filteredFetched = filterDimensions(
            fetchState.fetchedDimensions,
            '',
            filter
        )
        return [...filteredInitial, ...filteredFetched]
    }, [
        fixedDimensions,
        fetchState.fetchedDimensions,
        resolvedSearchTerm,
        filter,
    ])
    const isDisabledByFilter = useMemo(() => {
        const fixedDimensionTypes = fixedDimensions.map((d) => d.dimensionType)
        return computeIsDisabledByFilter(filter, [
            ...(dimensionTypes ?? []),
            ...fixedDimensionTypes,
        ])
    }, [dimensionTypes, filter, fixedDimensions])

    // Stable fetch function with access to latest values
    const performFetch = useStableCallback(async (page: number) => {
        if (!isInAsyncMode || fetchState.isFetching) {
            /* Note that this is a theoretical safeguard. The UnifiedSearchInput
             * delays state updates until loading completes and the card components
             * remount when the data source changes so this cannot really be called
             * during a fetch. And the internal logic in this hook should not allow,
             * this function to be called when the hook is not in async mode */
            logger.error(
                'performFetch was called during a fetch or for a fixed dimensions list, this should not happen.'
            )
            return
        }

        onFetchStart(page)
        if (page === 1) {
            lastFirstPageRequestRef.current = {
                searchTerm,
                dimensionTypes: requestedDimensionTypesKey,
            }
        }
        appDispatch(setDimensionListLoadStart(dimensionListKey!))

        try {
            const rawResponseData = await appDispatch(
                api.endpoints.query.initiate(
                    buildQuery({
                        baseQuery: baseQuery!,
                        dimensionTypes: requestedDimensionTypes,
                        searchTerm,
                        page,
                        nameProp: displayNameProperty,
                    })
                )
            ).unwrap()

            // Check if still mounted
            if (!isMounted()) {
                return
            }

            const { dimensions, nextPage } = transformer(rawResponseData)
            await completeDelayedFetchingMore()
            onFetchSuccess({
                dimensions,
                currentPage: page,
                nextPage,
                isNarrowedRequest:
                    searchTerm !== '' ||
                    requestedDimensionTypes?.length !== dimensionTypes?.length,
            })
            appDispatch(setDimensionListLoadSuccess(dimensionListKey!))
            setResolvedSearchTerm(searchTerm)
        } catch (error) {
            if (!isMounted()) {
                return
            }
            const parsedError = parseEngineError(error)
            onFetchError(parsedError)
            appDispatch(
                setDimensionListLoadError({
                    id: dimensionListKey!,
                    error: parsedError,
                })
            )
            setResolvedSearchTerm(searchTerm)
        }
    })
    const syncWithRequest = useStableCallback(() => {
        if (!isInAsyncMode) {
            setResolvedSearchTerm(searchTerm)
            return
        }
        const lastRequest = lastFirstPageRequestRef.current
        const isLastRequest =
            lastRequest?.searchTerm === searchTerm &&
            lastRequest.dimensionTypes === requestedDimensionTypesKey
        /* The filter, unlike the search term, can change during a fetch:
         * the next fetch then waits until that one is done. */
        if (!isLastRequest && !fetchState.isFetching) {
            performFetch(1)
        }
    })

    const loadMore = useCallback(() => {
        if (fetchState.nextPage !== null && !fetchState.isFetching) {
            performFetch(fetchState.nextPage)
            startDelayedFetchingMore()
        }
    }, [
        fetchState.nextPage,
        fetchState.isFetching,
        performFetch,
        startDelayedFetchingMore,
    ])

    // Register loading state in Redux on mount
    useEffect(() => {
        if (dimensionListKey) {
            appDispatch(addDimensionListLoadingState(dimensionListKey))

            return () => {
                appDispatch(removeDimensionListLoadingState(dimensionListKey))
            }
        }
    }, [appDispatch, dimensionListKey])

    useEffect(() => {
        syncWithRequest()
    }, [
        searchTerm,
        requestedDimensionTypesKey,
        isInAsyncMode,
        fetchState.isFetching,
        syncWithRequest,
    ])

    return useMemo(
        () => ({
            dimensions,
            isLoading: fetchState.isLoading,
            isFetchingMore: isDelayedFetchingMore,
            error: fetchState.error,
            hasMore: isInAsyncMode && fetchState.nextPage !== null,
            hasNoData: fixedDimensions.length === 0 && fetchState.hasNoData,
            loadMore,
            isDisabledByFilter,
            resolvedSearchTerm,
        }),
        [
            isInAsyncMode,
            dimensions,
            fetchState.isLoading,
            fetchState.nextPage,
            fetchState.error,
            fetchState.hasNoData,
            isDelayedFetchingMore,
            fixedDimensions.length,
            loadMore,
            isDisabledByFilter,
            resolvedSearchTerm,
        ]
    )
}

import { api } from '@api/api'
import { parseEngineError, type EngineError } from '@api/parse-engine-error'
import { useAppDispatch, useCurrentUser, useStableCallback } from '@hooks'
import { logger } from '@modules/logger'
import {
    addDimensionListLoadingState,
    removeDimensionListLoadingState,
    setDimensionListLoadError,
    setDimensionListLoadStart,
    setDimensionListLoadSuccess,
} from '@store/dimensions-selection-slice'
import type {
    DataSourceFilter,
    DimensionListKey,
    DimensionMetadataItem,
    DimensionType,
} from '@types'
import {
    useCallback,
    useEffect,
    useMemo,
    useReducer,
    useRef,
    useState,
} from 'react'
import { useIsMounted } from 'usehooks-ts'
import type { Transformer } from './default-transformer'
import { isFetchEnabledByFilter } from './filter-helpers'
import {
    buildQuery,
    getRequestedDimensionTypes,
    isFetchedOnceQuery,
    type DimensionListBaseQuery,
} from './query-helpers'
import { useIsDelayedFetchingMore } from './use-delayed-is-fetching-more'

export type ListFetchState = {
    isUninitialized: boolean
    isLoading: boolean
    isFetching: boolean
    isFetchingMore: boolean
    fetchedDimensions: DimensionMetadataItem[]
    nextPage: number | null
    error?: EngineError
    hasNoData: boolean
}
type FetchSuccessPayload = {
    dimensions: DimensionMetadataItem[]
    currentPage: number
    nextPage: number | null
    /* A search, or a filter that leaves out some of the list's types */
    isNarrowedRequest: boolean
}
type FetchStartAction = {
    type: 'FETCH_START'
    payload: {
        page: number
    }
}
type FetchSuccessAction = {
    type: 'FETCH_SUCCESS'
    payload: FetchSuccessPayload
}
type FetchErrorAction = {
    type: 'FETCH_ERROR'
    payload: EngineError
}

type DimensionListAction =
    FetchStartAction | FetchSuccessAction | FetchErrorAction

const initialDimensionListState: ListFetchState = {
    isUninitialized: true,
    isLoading: false,
    isFetching: false,
    isFetchingMore: false,
    fetchedDimensions: [],
    nextPage: null,
    error: undefined,
    hasNoData: false,
}

const reducer = (
    state: ListFetchState,
    action: DimensionListAction
): ListFetchState => {
    switch (action.type) {
        case 'FETCH_START':
            return {
                ...state,
                isUninitialized: false,
                isLoading: state.isUninitialized,
                isFetching: true,
                isFetchingMore: action.payload.page > 1,
                error: undefined,
            }

        case 'FETCH_SUCCESS': {
            const fetchedDimensions =
                action.payload.currentPage === 1
                    ? action.payload.dimensions
                    : [...state.fetchedDimensions, ...action.payload.dimensions]
            return {
                ...state,
                isUninitialized: false,
                isLoading: false,
                isFetchingMore: false,
                isFetching: false,
                fetchedDimensions,
                nextPage: action.payload.nextPage,
                error: undefined,
                hasNoData:
                    !action.payload.isNarrowedRequest &&
                    fetchedDimensions.length === 0,
            }
        }

        case 'FETCH_ERROR':
            return {
                ...state,
                isUninitialized: false,
                isLoading: false,
                isFetchingMore: false,
                isFetching: false,
                error: action.payload,
                hasNoData: false,
            }
        default:
            return state
    }
}

export const useListFetchState = (
    initialState: ListFetchState = initialDimensionListState
) => {
    const [fetchState, dispatch] = useReducer(reducer, initialState)
    const onFetchStart = useCallback(
        (page: number) => dispatch({ type: 'FETCH_START', payload: { page } }),
        []
    )

    const onFetchSuccess = useCallback(
        (payload: FetchSuccessPayload) =>
            dispatch({ type: 'FETCH_SUCCESS', payload }),
        []
    )

    const onFetchError = useCallback(
        (error: EngineError) =>
            dispatch({ type: 'FETCH_ERROR', payload: error }),
        []
    )

    return {
        fetchState,
        onFetchStart,
        onFetchSuccess,
        onFetchError,
    }
}

const NO_DIMENSIONS: DimensionMetadataItem[] = []

type UseFetchedDimensionsOptions = {
    dimensionListKey?: DimensionListKey
    baseQuery?: DimensionListBaseQuery
    dimensionTypes?: readonly DimensionType[]
    transformer: Transformer
    searchTerm: string
    filter: DataSourceFilter | null
}

type UseFetchedDimensionsResult = {
    fetchedDimensions: DimensionMetadataItem[]
    isLoading: boolean
    isFetchingMore: boolean
    error?: EngineError
    hasMore: boolean
    hasNoData: boolean
    loadMore: () => void
    resolvedSearchTerm: string
    resolvedFilter: DataSourceFilter | null
}

export const useFetchedDimensions = ({
    dimensionListKey,
    baseQuery,
    dimensionTypes,
    transformer,
    searchTerm,
    filter,
}: UseFetchedDimensionsOptions): UseFetchedDimensionsResult => {
    const appDispatch = useAppDispatch()
    const { displayNameProperty } = useCurrentUser().settings
    const { fetchState, onFetchStart, onFetchSuccess, onFetchError } =
        useListFetchState()
    const isMounted = useIsMounted()
    const {
        isDelayedFetchingMore,
        startDelayedFetchingMore,
        completeDelayedFetchingMore,
    } = useIsDelayedFetchingMore()
    const canFetch = Boolean(dimensionListKey && baseQuery)
    const isFetchedOnce = canFetch && isFetchedOnceQuery(baseQuery)
    const isServerSearched =
        canFetch &&
        !isFetchedOnce &&
        isFetchEnabledByFilter(dimensionTypes, filter)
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
        isServerSearched ? '' : searchTerm
    )
    const [resolvedFilter, setResolvedFilter] =
        useState<DataSourceFilter | null>(() =>
            isServerSearched ? null : filter
        )
    const resolveRequest = useCallback(
        (requestSearchTerm: string, requestFilter: DataSourceFilter | null) => {
            setResolvedSearchTerm(requestSearchTerm)
            setResolvedFilter(requestFilter)
        },
        []
    )

    // Stable fetch function with access to latest values
    const performFetch = useStableCallback(async (page: number) => {
        if ((!isServerSearched && !isFetchedOnce) || fetchState.isFetching) {
            /* Note that this is a theoretical safeguard. The UnifiedSearchInput
             * delays state updates until loading completes and the card components
             * remount when the data source changes so this cannot really be called
             * during a fetch. And the internal logic in this hook should not allow
             * this function to be called for a list that is neither searched on
             * the server nor fetched once */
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
                    isFetchedOnce
                        ? baseQuery!
                        : buildQuery({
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
                    !isFetchedOnce &&
                    (searchTerm !== '' ||
                        requestedDimensionTypes?.length !==
                            dimensionTypes?.length),
            })
            appDispatch(setDimensionListLoadSuccess(dimensionListKey!))
            resolveRequest(searchTerm, filter)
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
            resolveRequest(searchTerm, filter)
        }
    })
    const syncWithRequest = useStableCallback(() => {
        if (!isServerSearched) {
            resolveRequest(searchTerm, filter)
            /* Searching and filtering a list fetched once happen on the
             * client, so the list is fetched on mount (a card remounts when
             * the data source changes), and again only when a search follows
             * a failed fetch. */
            const lastRequest = lastFirstPageRequestRef.current
            const isRetryAfterError =
                fetchState.error !== undefined &&
                lastRequest?.searchTerm !== searchTerm
            if (
                isFetchedOnce &&
                !fetchState.isFetching &&
                (lastRequest === null || isRetryAfterError)
            ) {
                performFetch(1)
            }
            return
        }
        const lastRequest = lastFirstPageRequestRef.current
        const isLastRequest =
            lastRequest?.searchTerm === searchTerm &&
            lastRequest.dimensionTypes === requestedDimensionTypesKey
        /* The filter, unlike the search term, can change during a fetch:
         * the next fetch then waits until that one is done. */
        if (fetchState.isFetching) {
            return
        }
        if (isLastRequest) {
            resolveRequest(searchTerm, filter)
        } else {
            performFetch(1)
        }
    })

    const loadMore = useCallback(() => {
        if (
            isServerSearched &&
            fetchState.nextPage !== null &&
            !fetchState.isFetching
        ) {
            performFetch(fetchState.nextPage)
            startDelayedFetchingMore()
        }
    }, [
        isServerSearched,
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
        filter,
        requestedDimensionTypesKey,
        isServerSearched,
        fetchState.isFetching,
        syncWithRequest,
    ])

    const isResolvedFilterFetched =
        isFetchedOnce || isFetchEnabledByFilter(dimensionTypes, resolvedFilter)

    return useMemo(
        () => ({
            fetchedDimensions: isResolvedFilterFetched
                ? fetchState.fetchedDimensions
                : NO_DIMENSIONS,
            isLoading: fetchState.isLoading,
            isFetchingMore: isDelayedFetchingMore,
            error: fetchState.error,
            hasMore: isServerSearched && fetchState.nextPage !== null,
            hasNoData: fetchState.hasNoData,
            loadMore,
            resolvedSearchTerm,
            resolvedFilter,
        }),
        [
            fetchState.fetchedDimensions,
            fetchState.isLoading,
            fetchState.error,
            fetchState.nextPage,
            fetchState.hasNoData,
            isDelayedFetchingMore,
            isServerSearched,
            loadMore,
            resolvedSearchTerm,
            resolvedFilter,
            isResolvedFilterFetched,
        ]
    )
}

import { useDimensionListInfiniteQuery } from '@api/dimension-list-api'
import type { EngineError } from '@api/parse-engine-error'
import {
    useAppDispatch,
    useAppSelector,
    useCurrentUser,
    useStableCallback,
} from '@hooks'
import { skipToken } from '@reduxjs/toolkit/query/react'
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
    DataSourceFilter,
    DimensionListKey,
    DimensionMetadataItem,
    DimensionType,
} from '@types'
import { useEffect, useMemo, useRef, useState } from 'react'
import { computeIsDisabledByFilter, filterDimensions } from './filter-helpers'
import {
    getDimensionListRequest,
    isFetchedOnceQuery,
    type DimensionListBaseQuery,
} from './query-helpers'
import { useClientSideShownCount } from './use-client-side-shown-count'
import { useIsDelayedFetchingMore } from './use-delayed-is-fetching-more'

export type UseDimensionListOptions = {
    dimensionListKey?: DimensionListKey
    fixedDimensions?: DimensionMetadataItem[]
    baseQuery?: DimensionListBaseQuery
    dimensionTypes?: readonly DimensionType[]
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

type ListQuery = {
    searchTerm: string
    filter: DataSourceFilter | null
}

const DEFAULT_FIXED_DIMENSIONS: DimensionMetadataItem[] = []
const NO_DIMENSIONS: DimensionMetadataItem[] = []

/* The value of the last render in which it was ready, so a list keeps
 * showing what it showed until the data for a new search or filter is in. */
const useLastReadyValue = <T>(value: T, isReady: boolean): T => {
    const [lastReadyValue, setLastReadyValue] = useState(value)
    useEffect(() => {
        if (isReady) {
            setLastReadyValue(value)
        }
    }, [isReady, value])
    return isReady ? value : lastReadyValue
}

export const useDimensionList = ({
    dimensionListKey,
    fixedDimensions = DEFAULT_FIXED_DIMENSIONS,
    baseQuery,
    dimensionTypes,
}: UseDimensionListOptions): UseDimensionListResult => {
    const appDispatch = useAppDispatch()
    const { displayNameProperty } = useCurrentUser().settings
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const isFetchedOnce = isFetchedOnceQuery(baseQuery)

    const getRequest = (query: ListQuery) =>
        getDimensionListRequest({
            baseQuery: dimensionListKey ? baseQuery : undefined,
            dimensionTypes,
            nameProp: displayNameProperty,
            ...query,
        })
    const currentQuery = useMemo(
        () => ({ searchTerm, filter }),
        [searchTerm, filter]
    )
    const request = getRequest(currentQuery)
    const result = useDimensionListInfiniteQuery(request?.query ?? skipToken)
    const error = result.error as EngineError | undefined
    const isReady =
        request === null || result.currentData !== undefined || result.isError
    const shownQuery = useLastReadyValue(currentQuery, isReady)
    const shownRequest = getRequest(shownQuery)
    const hasShownRequest = shownRequest !== null
    const shownPages = isReady ? result.currentData : result.data

    const fetchedDimensions = useMemo(
        () =>
            hasShownRequest && shownPages
                ? shownPages.pages.flatMap((page) => page.dimensions)
                : NO_DIMENSIONS,
        [hasShownRequest, shownPages]
    )
    const { shownCount, loadMore: loadMoreShown } = useClientSideShownCount(
        shownQuery.searchTerm,
        shownQuery.filter
    )
    const matchingFetched = useMemo(
        () =>
            isFetchedOnce
                ? filterDimensions(
                      fetchedDimensions,
                      shownQuery.searchTerm,
                      shownQuery.filter
                  )
                : fetchedDimensions,
        [isFetchedOnce, fetchedDimensions, shownQuery]
    )
    const dimensions = useMemo(
        () => [
            ...filterDimensions(
                fixedDimensions,
                shownQuery.searchTerm,
                shownQuery.filter
            ),
            ...matchingFetched.slice(0, shownCount),
        ],
        [fixedDimensions, shownQuery, matchingFetched, shownCount]
    )

    /* Pages stay cached when the search or filter changes, so the list can
     * hold more fetched items than it shows. */
    const hasMoreFetched = matchingFetched.length > shownCount
    const canFetchMore = !isFetchedOnce && isReady && result.hasNextPage
    const hasMore = hasMoreFetched || canFetchMore
    const loadMore = useStableCallback(() => {
        if (hasMoreFetched) {
            loadMoreShown()
        } else if (canFetchMore && !result.isFetching) {
            result.fetchNextPage()
            loadMoreShown()
        }
    })
    const hasNoData =
        isReady &&
        shownRequest !== null &&
        !shownRequest.isNarrowed &&
        !error &&
        fixedDimensions.length === 0 &&
        fetchedDimensions.length === 0

    const {
        isDelayedFetchingMore,
        startDelayedFetchingMore,
        completeDelayedFetchingMore,
    } = useIsDelayedFetchingMore()
    const wasFetchingNextPageRef = useRef(false)
    useEffect(() => {
        if (result.isFetchingNextPage && !wasFetchingNextPageRef.current) {
            startDelayedFetchingMore()
        } else if (
            !result.isFetchingNextPage &&
            wasFetchingNextPageRef.current
        ) {
            completeDelayedFetchingMore()
        }
        wasFetchingNextPageRef.current = result.isFetchingNextPage
    }, [
        result.isFetchingNextPage,
        startDelayedFetchingMore,
        completeDelayedFetchingMore,
    ])

    /* Searching a list fetched once does not change its request, so a
     * failed fetch is tried again on the next search. */
    const refetchAfterError = useStableCallback(() => {
        if (isFetchedOnce && result.isError && !result.isFetching) {
            result.refetch()
        }
    })
    useEffect(() => {
        refetchAfterError()
    }, [searchTerm, refetchAfterError])

    useEffect(() => {
        if (dimensionListKey) {
            appDispatch(addDimensionListLoadingState(dimensionListKey))
            return () => {
                appDispatch(removeDimensionListLoadingState(dimensionListKey))
            }
        }
    }, [appDispatch, dimensionListKey])
    useEffect(() => {
        if (!dimensionListKey) {
            return
        }
        if (result.isFetching) {
            appDispatch(setDimensionListLoadStart(dimensionListKey))
        } else if (error) {
            appDispatch(
                setDimensionListLoadError({ id: dimensionListKey, error })
            )
        } else {
            appDispatch(setDimensionListLoadSuccess(dimensionListKey))
        }
    }, [appDispatch, dimensionListKey, result.isFetching, error])

    const isDisabledByFilter = useMemo(
        () =>
            computeIsDisabledByFilter(filter, [
                ...(dimensionTypes ?? []),
                ...fixedDimensions.map(({ dimensionType }) => dimensionType),
            ]),
        [dimensionTypes, filter, fixedDimensions]
    )

    return useMemo(
        () => ({
            dimensions,
            isLoading: result.isLoading,
            isFetchingMore: isDelayedFetchingMore,
            error: isReady ? error : undefined,
            hasMore,
            hasNoData,
            loadMore,
            isDisabledByFilter,
            resolvedSearchTerm: shownQuery.searchTerm,
        }),
        [
            dimensions,
            result.isLoading,
            isDelayedFetchingMore,
            isReady,
            error,
            hasMore,
            hasNoData,
            loadMore,
            isDisabledByFilter,
            shownQuery.searchTerm,
        ]
    )
}

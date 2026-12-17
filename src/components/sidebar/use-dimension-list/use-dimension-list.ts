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
import type { SearchResults } from './search-results'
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
    isEntireListEmpty: boolean
    loadMore: () => void
    isDisabledByFilter: boolean
    /* Whether the shown items are for the current search and filter */
    isSettled: boolean
    resolvedSearchTerm: string
    resolvedFilter: DataSourceFilter | null
    searchResults: SearchResults
}

const DEFAULT_FIXED_DIMENSIONS: DimensionMetadataItem[] = []
const NO_DIMENSIONS: DimensionMetadataItem[] = []

/* The value while it is settled, otherwise the last value that was: a list
 * keeps showing what it showed until the data for a new search or filter is
 * in. */
const useSettledValue = <T>(value: T, isSettled: boolean): T => {
    const [settledValue, setSettledValue] = useState(value)
    useEffect(() => {
        if (isSettled) {
            setSettledValue(value)
        }
    }, [isSettled, value])
    return isSettled ? value : settledValue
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
    /* A list's base query does not change while it is mounted, so an empty
     * remote list stays empty and is not fetched again. */
    const [isRemoteListKnownEmpty, setIsRemoteListKnownEmpty] = useState(false)

    const fetchableBaseQuery =
        dimensionListKey && !isRemoteListKnownEmpty ? baseQuery : undefined
    const request = useMemo(
        () =>
            getDimensionListRequest({
                baseQuery: fetchableBaseQuery,
                dimensionTypes,
                searchTerm,
                filter,
                nameProp: displayNameProperty,
            }),
        [
            fetchableBaseQuery,
            dimensionTypes,
            searchTerm,
            filter,
            displayNameProperty,
        ]
    )
    const result = useDimensionListInfiniteQuery(request?.query ?? skipToken)
    const error = result.error as EngineError | undefined
    const isSettled =
        request === null || result.currentData !== undefined || result.isError
    const currentList = useMemo(
        () => ({
            searchTerm,
            filter,
            fetchedDimensions:
                result.currentData?.pages.flatMap((page) => page.dimensions) ??
                NO_DIMENSIONS,
        }),
        [searchTerm, filter, result.currentData]
    )
    const shownList = useSettledValue(currentList, isSettled)
    const isRemoteListEmpty =
        isRemoteListKnownEmpty ||
        (isSettled &&
            request !== null &&
            !request.isNarrowed &&
            !error &&
            shownList.fetchedDimensions.length === 0)
    if (isRemoteListEmpty && !isRemoteListKnownEmpty) {
        setIsRemoteListKnownEmpty(true)
    }
    const isEntireListEmpty = isRemoteListEmpty && fixedDimensions.length === 0

    const { shownCount, loadMore: loadMoreShown } = useClientSideShownCount(
        shownList.searchTerm,
        shownList.filter
    )
    const matchingFetched = useMemo(
        () =>
            isFetchedOnce
                ? filterDimensions(
                      shownList.fetchedDimensions,
                      shownList.searchTerm,
                      shownList.filter
                  )
                : shownList.fetchedDimensions,
        [isFetchedOnce, shownList]
    )
    const dimensions = useMemo(
        () => [
            ...filterDimensions(
                fixedDimensions,
                shownList.searchTerm,
                shownList.filter
            ),
            ...matchingFetched.slice(0, shownCount),
        ],
        [fixedDimensions, shownList, matchingFetched, shownCount]
    )
    const getSearchResults = (): SearchResults => {
        if (!isSettled) {
            return 'pending'
        }
        return dimensions.length > 0 ? 'found' : 'notFound'
    }
    const searchResults = getSearchResults()

    /* Pages stay cached when the search or filter changes, so the list can
     * hold more fetched items than it shows. */
    const hasMoreFetched = matchingFetched.length > shownCount
    const canFetchMore = !isFetchedOnce && isSettled && result.hasNextPage
    const hasMore = hasMoreFetched || canFetchMore
    const loadMore = useStableCallback(() => {
        if (hasMoreFetched) {
            loadMoreShown()
        } else if (canFetchMore && !result.isFetching) {
            result.fetchNextPage()
            loadMoreShown()
        }
    })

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
            error: isSettled ? error : undefined,
            hasMore,
            isEntireListEmpty,
            loadMore,
            isDisabledByFilter,
            isSettled,
            resolvedSearchTerm: shownList.searchTerm,
            resolvedFilter: shownList.filter,
            searchResults,
        }),
        [
            dimensions,
            result.isLoading,
            isDelayedFetchingMore,
            isSettled,
            error,
            hasMore,
            isEntireListEmpty,
            loadMore,
            isDisabledByFilter,
            shownList.searchTerm,
            shownList.filter,
            searchResults,
        ]
    )
}

import { useDimensionListInfiniteQuery } from '@api/dimension-list-api'
import type { EngineError } from '@api/parse-engine-error'
import { useAppSelector, useCurrentUser, useStableCallback } from '@hooks'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { getFilter, getSearchTerm } from '@store/dimensions-selection-slice'
import type {
    DimensionListKey,
    DimensionMetadataItem,
    DimensionType,
} from '@types'
import { useEffect, useMemo, useRef, useState } from 'react'
import {
    getDimensionListRequest,
    isDimensionListNarrowed,
    type PagedBaseQuery,
} from './query-helpers'
import { useClientSideShownCount } from './use-client-side-shown-count'
import { useIsDelayedFetchingMore } from './use-delayed-is-fetching-more'
import type { FetchedDimensions } from './use-dimension-list-result'
import { useReportListLoadState } from './use-report-list-load-state'
import { useSettledValue } from './use-settled-value'

type UsePagedDimensionsOptions = {
    listKey: DimensionListKey
    baseQuery: PagedBaseQuery
    dimensionTypes?: readonly DimensionType[]
}

const NO_DIMENSIONS: DimensionMetadataItem[] = []

export const usePagedDimensions = ({
    listKey,
    baseQuery,
    dimensionTypes,
}: UsePagedDimensionsOptions): FetchedDimensions => {
    const { displayNameProperty } = useCurrentUser().settings
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    /* A list's base query does not change while it is mounted, so an empty
     * remote list stays empty and is not fetched again on a search. */
    const [isRemoteListKnownEmpty, setIsRemoteListKnownEmpty] = useState(false)

    const request = useMemo(
        () =>
            isRemoteListKnownEmpty
                ? null
                : getDimensionListRequest({
                      baseQuery,
                      dimensionTypes,
                      searchTerm,
                      filter,
                      nameProp: displayNameProperty,
                  }),
        [
            isRemoteListKnownEmpty,
            baseQuery,
            dimensionTypes,
            searchTerm,
            filter,
            displayNameProperty,
        ]
    )
    const result = useDimensionListInfiniteQuery(request ?? skipToken)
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
        (!isDimensionListNarrowed({ dimensionTypes, searchTerm, filter }) &&
            result.currentData?.pages[0].dimensions.length === 0)
    if (isRemoteListEmpty && !isRemoteListKnownEmpty) {
        setIsRemoteListKnownEmpty(true)
    }

    const { shownCount, loadMore: loadMoreShown } = useClientSideShownCount(
        shownList.searchTerm,
        shownList.filter
    )
    const dimensions = useMemo(
        () => shownList.fetchedDimensions.slice(0, shownCount),
        [shownList, shownCount]
    )

    /* Pages stay cached when the search or filter changes, so the list can
     * hold more fetched items than it shows. */
    const hasMoreFetched = shownList.fetchedDimensions.length > shownCount
    const canFetchMore = isSettled && result.hasNextPage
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

    useReportListLoadState(listKey, { isFetching: result.isFetching, error })

    return useMemo(
        () => ({
            dimensions,
            isSettled,
            resolvedSearchTerm: shownList.searchTerm,
            resolvedFilter: shownList.filter,
            isLoading: result.isLoading,
            isFetchingMore: isDelayedFetchingMore,
            error: isSettled ? error : undefined,
            hasMore,
            loadMore,
            isRemoteListEmpty,
        }),
        [
            dimensions,
            isSettled,
            shownList.searchTerm,
            shownList.filter,
            result.isLoading,
            isDelayedFetchingMore,
            error,
            hasMore,
            loadMore,
            isRemoteListEmpty,
        ]
    )
}

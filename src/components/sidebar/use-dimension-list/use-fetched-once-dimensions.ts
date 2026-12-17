import { useDimensionListAllQuery } from '@api/dimension-list-api'
import type { EngineError } from '@api/parse-engine-error'
import { useAppSelector, useStableCallback } from '@hooks'
import { skipToken } from '@reduxjs/toolkit/query/react'
import { getFilter, getSearchTerm } from '@store/dimensions-selection-slice'
import type { DimensionListKey, DimensionMetadataItem } from '@types'
import { useEffect, useMemo } from 'react'
import { filterDimensions } from './filter-helpers'
import type { DimensionListBaseQuery } from './query-helpers'
import { useClientSideShownCount } from './use-client-side-shown-count'
import type { FetchedDimensions } from './use-dimension-list-result'
import { useRememberRemoteListEmpty } from './use-remember-remote-list-empty'
import { useReportListLoadState } from './use-report-list-load-state'
import { useSettledValue } from './use-settled-value'

type UseFetchedOnceDimensionsOptions = {
    listKey: DimensionListKey
    baseQuery: DimensionListBaseQuery
}

const NO_DIMENSIONS: DimensionMetadataItem[] = []

export const useFetchedOnceDimensions = ({
    listKey,
    baseQuery,
}: UseFetchedOnceDimensionsOptions): FetchedDimensions => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const { isKnownEmpty, remember } = useRememberRemoteListEmpty()

    const result = useDimensionListAllQuery(
        isKnownEmpty ? skipToken : baseQuery
    )
    const error = result.error as EngineError | undefined
    const isSettled =
        isKnownEmpty || result.currentData !== undefined || result.isError
    const currentList = useMemo(
        () => ({
            searchTerm,
            filter,
            fetchedDimensions: result.currentData?.dimensions ?? NO_DIMENSIONS,
        }),
        [searchTerm, filter, result.currentData]
    )
    const shownList = useSettledValue(currentList, isSettled)
    const isRemoteListEmpty = remember(
        isSettled && !error && shownList.fetchedDimensions.length === 0
    )

    const { shownCount, loadMore } = useClientSideShownCount(
        shownList.searchTerm,
        shownList.filter
    )
    const matchingDimensions = useMemo(
        () =>
            filterDimensions(
                shownList.fetchedDimensions,
                shownList.searchTerm,
                shownList.filter
            ),
        [shownList]
    )
    const dimensions = useMemo(
        () => matchingDimensions.slice(0, shownCount),
        [matchingDimensions, shownCount]
    )
    const hasMore = matchingDimensions.length > shownCount

    /* Searching a list fetched once does not change its request, so a
     * failed fetch is tried again on the next search. */
    const refetchAfterError = useStableCallback(() => {
        if (result.isError && !result.isFetching) {
            result.refetch()
        }
    })
    useEffect(() => {
        refetchAfterError()
    }, [searchTerm, refetchAfterError])

    useReportListLoadState(listKey, { isFetching: result.isFetching, error })

    return useMemo(
        () => ({
            dimensions,
            isSettled,
            resolvedSearchTerm: shownList.searchTerm,
            resolvedFilter: shownList.filter,
            isLoading: result.isLoading,
            isFetchingMore: false,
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
            error,
            hasMore,
            loadMore,
            isRemoteListEmpty,
        ]
    )
}

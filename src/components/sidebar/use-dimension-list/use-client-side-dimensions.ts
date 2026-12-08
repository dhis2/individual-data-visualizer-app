import type { DataSourceFilter, DimensionMetadataItem } from '@types'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { filterDimensions } from './filter-helpers'
import { DIMENSION_LIST_PAGE_SIZE } from './query-helpers'

type ShownCount = {
    count: number
    searchTerm: string
    filter: DataSourceFilter | null
}

export const useClientSideDimensions = (
    dimensions: DimensionMetadataItem[],
    searchTerm: string,
    filter: DataSourceFilter | null
) => {
    const [shownCount, setShownCount] = useState<ShownCount>({
        count: DIMENSION_LIST_PAGE_SIZE,
        searchTerm,
        filter,
    })
    const isShownCountCurrent =
        shownCount.searchTerm === searchTerm && shownCount.filter === filter
    const count = isShownCountCurrent
        ? shownCount.count
        : DIMENSION_LIST_PAGE_SIZE
    const matchingDimensions = useMemo(
        () => filterDimensions(dimensions, searchTerm, filter),
        [dimensions, searchTerm, filter]
    )
    const loadMore = useCallback(
        () =>
            setShownCount({
                count: count + DIMENSION_LIST_PAGE_SIZE,
                searchTerm,
                filter,
            }),
        [count, searchTerm, filter]
    )

    /* Without this, a count shown for an earlier search would come back
     * when that search is made again. */
    useEffect(() => {
        if (!isShownCountCurrent) {
            setShownCount({
                count: DIMENSION_LIST_PAGE_SIZE,
                searchTerm,
                filter,
            })
        }
    }, [isShownCountCurrent, searchTerm, filter])

    return useMemo(
        () => ({
            dimensions: matchingDimensions.slice(0, count),
            hasMore: matchingDimensions.length > count,
            loadMore,
        }),
        [matchingDimensions, count, loadMore]
    )
}

import type { DataSourceFilter, DimensionMetadataItem } from '@types'
import { useCallback, useMemo, useState } from 'react'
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

    if (!isShownCountCurrent) {
        setShownCount({ count: DIMENSION_LIST_PAGE_SIZE, searchTerm, filter })
    }

    const count = isShownCountCurrent
        ? shownCount.count
        : DIMENSION_LIST_PAGE_SIZE
    const matchingDimensions = useMemo(
        () => filterDimensions(dimensions, searchTerm, filter),
        [dimensions, searchTerm, filter]
    )
    const loadMore = useCallback(
        () =>
            setShownCount((current) => ({
                ...current,
                count: current.count + DIMENSION_LIST_PAGE_SIZE,
            })),
        []
    )

    return useMemo(
        () => ({
            dimensions: matchingDimensions.slice(0, count),
            hasMore: matchingDimensions.length > count,
            loadMore,
        }),
        [matchingDimensions, count, loadMore]
    )
}

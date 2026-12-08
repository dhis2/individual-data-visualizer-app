import type { DataSourceFilter, DimensionMetadataItem } from '@types'
import { useCallback, useLayoutEffect, useMemo, useState } from 'react'
import { filterDimensions } from './filter-helpers'
import { DIMENSION_LIST_PAGE_SIZE } from './query-helpers'

export const useClientSideDimensions = (
    dimensions: DimensionMetadataItem[],
    searchTerm: string,
    filter: DataSourceFilter | null
) => {
    const [shownCount, setShownCount] = useState(DIMENSION_LIST_PAGE_SIZE)
    const matchingDimensions = useMemo(
        () => filterDimensions(dimensions, searchTerm, filter),
        [dimensions, searchTerm, filter]
    )
    const loadMore = useCallback(
        () => setShownCount((count) => count + DIMENSION_LIST_PAGE_SIZE),
        []
    )

    /* A layout effect, so the list is never painted with the count of the
     * previous search or filter. */
    useLayoutEffect(() => {
        setShownCount(DIMENSION_LIST_PAGE_SIZE)
    }, [searchTerm, filter])

    return useMemo(
        () => ({
            dimensions: matchingDimensions.slice(0, shownCount),
            hasMore: matchingDimensions.length > shownCount,
            loadMore,
        }),
        [matchingDimensions, shownCount, loadMore]
    )
}

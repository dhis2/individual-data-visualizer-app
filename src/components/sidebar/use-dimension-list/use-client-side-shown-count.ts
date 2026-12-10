import type { DataSourceFilter } from '@types'
import { useCallback, useLayoutEffect, useState } from 'react'
import { DIMENSION_LIST_PAGE_SIZE } from './query-helpers'

export const useClientSideShownCount = (
    searchTerm: string,
    filter: DataSourceFilter | null
) => {
    const [shownCount, setShownCount] = useState(DIMENSION_LIST_PAGE_SIZE)
    const loadMore = useCallback(
        () => setShownCount((count) => count + DIMENSION_LIST_PAGE_SIZE),
        []
    )

    /* A layout effect, so the list is never painted with the count of the
     * previous search or filter. */
    useLayoutEffect(() => {
        setShownCount(DIMENSION_LIST_PAGE_SIZE)
    }, [searchTerm, filter])

    return { shownCount, loadMore }
}

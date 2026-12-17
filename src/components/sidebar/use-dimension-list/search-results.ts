import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import { useAppSelector } from '@hooks'
import { getFilter, getSearchTerm } from '@store/dimensions-selection-slice'

export type SearchResults = 'pending' | 'found' | 'notFound'

/* Pending while the list still shows the items of an earlier search or
 * filter. */
export const useSearchResults = ({
    dimensions,
    isSettled,
    resolvedSearchTerm,
    resolvedFilter,
}: UseDimensionListResult): SearchResults => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    if (
        !isSettled ||
        resolvedSearchTerm !== searchTerm ||
        resolvedFilter !== filter
    ) {
        return 'pending'
    }
    return dimensions.length > 0 ? 'found' : 'notFound'
}

/* The results of a card with several lists: pending until every list has
 * reported results for the current search and filter. */
export const combineSearchResults = (
    results: ReadonlyArray<SearchResults | undefined>
): SearchResults => {
    if (
        results.length === 0 ||
        results.some((result) => result === undefined || result === 'pending')
    ) {
        return 'pending'
    }
    return results.includes('found') ? 'found' : 'notFound'
}

/* Whether a list has results for the current search and filter: pending
 * while it still shows the items of an earlier one. */
export type SearchResults = 'pending' | 'found' | 'notFound'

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

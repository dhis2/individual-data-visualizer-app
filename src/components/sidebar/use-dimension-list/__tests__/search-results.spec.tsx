import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import {
    initialState as dimensionSelectionInitialState,
    dimensionSelectionSlice,
} from '@store/dimensions-selection-slice'
import { renderHookWithAppWrapper } from '@test-utils/app-wrapper'
import { describe, expect, it } from 'vitest'
import { combineSearchResults, useSearchResults } from '../search-results'

describe('useSearchResults', () => {
    const renderSearchResults = (
        list: Partial<UseDimensionListResult>,
        searchTerm = 'we'
    ) =>
        renderHookWithAppWrapper(
            () =>
                useSearchResults({
                    dimensions: [],
                    isLoading: false,
                    isFetchingMore: false,
                    hasMore: false,
                    hasNoData: false,
                    loadMore: () => undefined,
                    isDisabledByFilter: false,
                    isSettled: true,
                    resolvedSearchTerm: searchTerm,
                    resolvedFilter: null,
                    ...list,
                }),
            {
                partialStore: {
                    reducer: {
                        dimensionSelection: dimensionSelectionSlice.reducer,
                    },
                    preloadedState: {
                        dimensionSelection: {
                            ...dimensionSelectionInitialState,
                            searchTerm,
                        },
                    },
                },
            }
        )

    it('is pending while the list waits for its first response', async () => {
        const { result } = await renderSearchResults({ isSettled: false })
        expect(result.current).toBe('pending')
    })

    it('is pending while the list shows the results of another search', async () => {
        const { result } = await renderSearchResults(
            { resolvedSearchTerm: 'we' },
            'wei'
        )
        expect(result.current).toBe('pending')
    })

    it('is found when the list has results for the current search', async () => {
        const { result } = await renderSearchResults({
            dimensions: [
                {
                    id: 'de1',
                    dimensionId: 'de1',
                    name: 'Weight',
                    dimensionType: 'DATA_ELEMENT',
                },
            ],
        })
        expect(result.current).toBe('found')
    })

    it('is notFound when the list has no results for the current search', async () => {
        const { result } = await renderSearchResults({})
        expect(result.current).toBe('notFound')
    })
})

describe('combineSearchResults', () => {
    it('is pending before every list has reported', () => {
        expect(combineSearchResults(['found', undefined])).toBe('pending')
    })

    it('is pending while any list waits for its results', () => {
        expect(combineSearchResults(['found', 'pending'])).toBe('pending')
    })

    it('is pending without lists', () => {
        expect(combineSearchResults([])).toBe('pending')
    })

    it('is found when any list has results', () => {
        expect(combineSearchResults(['notFound', 'found'])).toBe('found')
    })

    it('is notFound when no list has results', () => {
        expect(combineSearchResults(['notFound', 'notFound'])).toBe('notFound')
    })
})

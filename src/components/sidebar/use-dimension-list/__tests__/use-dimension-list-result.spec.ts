import type { EngineError } from '@api/parse-engine-error'
import {
    dimensionSelectionSlice,
    setFilter,
    setSearchTerm,
} from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { setupStore } from '@test-utils/setup-store'
import { act } from '@testing-library/react'
import type { DataSourceFilter, DimensionMetadataItem } from '@types'
import { describe, expect, it, vi } from 'vitest'
import {
    useDimensionListResult,
    type FetchedDimensions,
} from '../use-dimension-list-result'
import { createDimension, ids } from './dimension-list-test-setup'

const orgUnit = createDimension('ou', 'ORGANISATION_UNIT', 'Org unit')
const eventDate = createDimension('pe', 'PERIOD', 'Event date')
const dataElement = createDimension('de-1', 'DATA_ELEMENT', 'Malaria cases')

const createFetched = (
    overrides: Partial<FetchedDimensions> = {}
): FetchedDimensions => ({
    dimensions: [dataElement],
    isSettled: true,
    resolvedSearchTerm: '',
    resolvedFilter: null,
    isLoading: false,
    isFetchingMore: false,
    hasMore: false,
    loadMore: () => {},
    isRemoteListEmpty: false,
    ...overrides,
})

const renderResult = ({
    fixedDimensions,
    fetched,
    searchTerm = '',
    filter = null,
}: {
    fixedDimensions?: DimensionMetadataItem[]
    fetched?: FetchedDimensions
    searchTerm?: string
    filter?: DataSourceFilter | null
}) => {
    const store = setupStore(
        { dimensionSelection: dimensionSelectionSlice.reducer },
        {
            dimensionSelection: {
                ...dimensionSelectionSlice.getInitialState(),
                searchTerm,
                filter,
            },
        }
    )
    return renderHookWithReduxStoreProvider(
        () =>
            useDimensionListResult({
                fixedDimensions,
                dimensionTypes: ['DATA_ELEMENT'],
                fetched,
            }),
        store
    )
}

describe('useDimensionListResult', () => {
    describe('without a fetched part', () => {
        it('searches and filters the fixed items straight away', () => {
            const { result, store } = renderResult({
                fixedDimensions: [orgUnit, eventDate],
            })
            expect(ids(result.current.dimensions)).toEqual(['ou', 'pe'])
            expect(result.current.searchResults).toBe('found')

            act(() => {
                store.dispatch(setSearchTerm('event'))
            })
            expect(ids(result.current.dimensions)).toEqual(['pe'])

            act(() => {
                store.dispatch(setSearchTerm('malaria'))
            })
            expect(result.current.dimensions).toEqual([])
            expect(result.current.searchResults).toBe('notFound')

            act(() => {
                store.dispatch(setSearchTerm(''))
                store.dispatch(setFilter('ORGANISATION_UNIT'))
            })
            expect(ids(result.current.dimensions)).toEqual(['ou'])
        })

        it('is settled, not loading and has nothing more, for the current search and filter', () => {
            const { result } = renderResult({
                fixedDimensions: [orgUnit],
                searchTerm: 'org',
                filter: 'ORGANISATION_UNIT',
            })

            expect(result.current).toMatchObject({
                isSettled: true,
                isLoading: false,
                isFetchingMore: false,
                hasMore: false,
                isEntireListEmpty: false,
                resolvedSearchTerm: 'org',
                resolvedFilter: 'ORGANISATION_UNIT',
            })
        })
    })

    describe('with a fetched part', () => {
        it('puts the fixed items in front of the fetched items', () => {
            const { result } = renderResult({
                fixedDimensions: [orgUnit],
                fetched: createFetched(),
            })

            expect(ids(result.current.dimensions)).toEqual(['ou', 'de-1'])
        })

        it('filters the fixed items by the search the fetched items are shown for', () => {
            const { result } = renderResult({
                fixedDimensions: [orgUnit, eventDate],
                fetched: createFetched({
                    isSettled: false,
                    resolvedSearchTerm: '',
                }),
                searchTerm: 'event',
            })

            expect(ids(result.current.dimensions)).toEqual(['ou', 'pe', 'de-1'])
            expect(result.current.resolvedSearchTerm).toBe('')
        })

        it('is pending while the fetched part is not settled', () => {
            const { result } = renderResult({
                fetched: createFetched({ isSettled: false }),
            })

            expect(result.current.searchResults).toBe('pending')
        })

        it.each([
            {
                expected: 'found',
                when: 'a fixed item matches',
                fixed: [eventDate],
                fetched: [],
            },
            {
                expected: 'found',
                when: 'a fetched item matches',
                fixed: [],
                fetched: [dataElement],
            },
            {
                expected: 'notFound',
                when: 'nothing matches',
                fixed: [orgUnit],
                fetched: [],
            },
        ])('is $expected when $when', ({ expected, fixed, fetched }) => {
            const { result } = renderResult({
                fixedDimensions: fixed,
                fetched: createFetched({
                    dimensions: fetched,
                    resolvedSearchTerm: 'a',
                }),
                searchTerm: 'a',
            })

            expect(result.current.searchResults).toBe(expected)
        })

        it.each([
            {
                expected: true,
                when: 'the remote list is empty and there are no fixed items',
                isRemoteListEmpty: true,
                fixed: [],
            },
            {
                expected: false,
                when: 'there are fixed items',
                isRemoteListEmpty: true,
                fixed: [orgUnit],
            },
            {
                expected: false,
                when: 'the remote list is not empty',
                isRemoteListEmpty: false,
                fixed: [],
            },
        ])(
            'isEntireListEmpty is $expected when $when',
            ({ expected, isRemoteListEmpty, fixed }) => {
                const { result } = renderResult({
                    fixedDimensions: fixed,
                    fetched: createFetched({
                        dimensions: [],
                        isRemoteListEmpty,
                    }),
                })

                expect(result.current.isEntireListEmpty).toBe(expected)
            }
        )

        it('passes on the fetch state of the fetched part', () => {
            const error = { message: 'Boom' } as EngineError
            const loadMore = vi.fn()
            const { result } = renderResult({
                fetched: createFetched({
                    isLoading: true,
                    isFetchingMore: true,
                    hasMore: true,
                    error,
                    loadMore,
                    resolvedFilter: 'DATA_ELEMENT',
                }),
            })

            expect(result.current).toMatchObject({
                isLoading: true,
                isFetchingMore: true,
                hasMore: true,
                error,
                resolvedFilter: 'DATA_ELEMENT',
            })
            result.current.loadMore()
            expect(loadMore).toHaveBeenCalled()
        })
    })

    it('reports when the filter is outside the list types and its fixed items', () => {
        const { result, store } = renderResult({
            fixedDimensions: [orgUnit],
            fetched: createFetched(),
        })
        expect(result.current.isDisabledByFilter).toBe(false)

        act(() => {
            store.dispatch(setFilter('PROGRAM_INDICATOR'))
        })
        expect(result.current.isDisabledByFilter).toBe(true)

        act(() => {
            store.dispatch(setFilter('ORGANISATION_UNIT'))
        })
        expect(result.current.isDisabledByFilter).toBe(false)
    })
})

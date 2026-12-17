import {
    clearFilter,
    setFilter,
    setSearchTerm,
} from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { act } from '@testing-library/react'
import type { DimensionMetadataItem } from '@types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDimensionList } from '..'
import type { DimensionListBaseQuery } from '../query-helpers'
import {
    asAppStore,
    createDimension,
    ids,
    settle,
    setup,
    type Respond,
    type TestStore,
} from './dimension-list-test-setup'

vi.mock(
    '@components/app-wrapper/cached-data/cached-data-provider',
    async (importOriginal) => {
        const { stubCachedData } = await import('@test-utils/cached-data-stub')
        return {
            ...(await importOriginal<object>()),
            useCurrentUser: () => stubCachedData().currentUser,
        }
    }
)

describe('useDimensionList', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    describe('a list of fixed items only', () => {
        const fixedDimensions = [
            createDimension('ou', 'ORGANISATION_UNIT', 'Org unit'),
            createDimension('pe', 'PERIOD', 'Event date'),
        ]

        it('searches and filters the fixed items straight away, without a request', async () => {
            const { store, requests } = setup({ respond: () => ({}) })
            const { result } = renderHookWithReduxStoreProvider(
                () => useDimensionList({ fixedDimensions }),
                asAppStore(store)
            )

            expect(result.current.isLoading).toBe(false)
            expect(ids(result.current.dimensions)).toEqual(['ou', 'pe'])

            act(() => {
                store.dispatch(setSearchTerm('event'))
            })
            expect(ids(result.current.dimensions)).toEqual(['pe'])

            act(() => {
                store.dispatch(setSearchTerm(''))
                store.dispatch(setFilter('ORGANISATION_UNIT'))
            })
            expect(ids(result.current.dimensions)).toEqual(['ou'])

            await settle()
            expect(requests).toHaveLength(0)
        })

        it('does not fetch without a list key, even with a base query', async () => {
            const { store, requests } = setup({ respond: () => ({}) })
            renderHookWithReduxStoreProvider(
                () =>
                    useDimensionList({
                        fixedDimensions,
                        baseQuery: {
                            resource: 'dimensions',
                            params: { paging: true },
                        },
                    }),
                asAppStore(store)
            )
            await settle()

            expect(requests).toHaveLength(0)
        })
    })

    describe('a list fetched once', () => {
        const fetchedOnceQuery: DimensionListBaseQuery = {
            resource: 'trackedEntityTypes',
            id: 'tet1',
            params: { paging: false },
        }
        const attributes: DimensionMetadataItem[] = Array.from(
            { length: 25 },
            (_, index) => {
                const number = String(index + 1).padStart(2, '0')
                return {
                    id: `tet1.attr-${number}`,
                    dimensionId: `attr-${number}`,
                    name: `Attribute ${number}`,
                    valueType: 'TEXT',
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    trackedEntityTypeId: 'tet1',
                }
            }
        )
        const toResponse = (items: DimensionMetadataItem[]) => ({
            trackedEntityTypeAttributes: items.map(
                ({ dimensionId, name, valueType }) => ({
                    trackedEntityAttribute: {
                        id: dimensionId,
                        name,
                        valueType,
                    },
                })
            ),
        })
        const registrationOrgUnit = createDimension(
            'ou',
            'ORGANISATION_UNIT',
            'Registration org. unit'
        )

        const renderFetchedOnceList = ({
            store,
            fixedDimensions,
        }: {
            store: TestStore
            fixedDimensions?: DimensionMetadataItem[]
        }) =>
            renderHookWithReduxStoreProvider(
                () =>
                    useDimensionList({
                        dimensionListKey: 'tracked-entity-type',
                        baseQuery: fetchedOnceQuery,
                        dimensionTypes: ['PROGRAM_ATTRIBUTE'],
                        fixedDimensions,
                    }),
                asAppStore(store)
            )
        const respondWith =
            (items: DimensionMetadataItem[] = attributes): Respond =>
            () =>
                toResponse(items)

        it('fetches its base query once, without page or filter params', async () => {
            const { store, requests } = setup({
                respond: respondWith(),
                searchTerm: 'attr',
            })
            const { result } = renderFetchedOnceList({ store })
            await settle()

            act(() => {
                store.dispatch(setSearchTerm('attribute'))
            })
            act(() => {
                store.dispatch(setFilter('PROGRAM_ATTRIBUTE'))
            })
            act(() => result.current.loadMore())
            await settle()

            expect(requests).toEqual([fetchedOnceQuery])
        })

        it('searches and filters on the client straight away', async () => {
            const { store } = setup({ respond: respondWith() })
            const { result } = renderFetchedOnceList({
                store,
                fixedDimensions: [registrationOrgUnit],
            })
            await settle()

            act(() => {
                store.dispatch(setSearchTerm('attribute 2'))
            })

            expect(ids(result.current.dimensions)).toEqual([
                'tet1.attr-20',
                'tet1.attr-21',
                'tet1.attr-22',
                'tet1.attr-23',
                'tet1.attr-24',
                'tet1.attr-25',
            ])
            expect(result.current.resolvedSearchTerm).toBe('attribute 2')
            expect(result.current.hasMore).toBe(false)

            act(() => {
                store.dispatch(setSearchTerm(''))
                store.dispatch(setFilter('ORGANISATION_UNIT'))
            })

            expect(ids(result.current.dimensions)).toEqual(['ou'])
        })

        it('puts the fixed items in front and shows 10 attributes at first', async () => {
            const { store } = setup({ respond: respondWith() })
            const { result } = renderFetchedOnceList({
                store,
                fixedDimensions: [registrationOrgUnit],
            })
            await settle()

            expect(result.current.dimensions).toEqual([
                registrationOrgUnit,
                ...attributes.slice(0, 10),
            ])
            expect(result.current.hasMore).toBe(true)
        })

        it('shows 10 more on each loadMore, without a loading state, until every item is shown', async () => {
            const { store } = setup({ respond: respondWith() })
            const { result } = renderFetchedOnceList({ store })
            await settle()

            act(() => result.current.loadMore())
            expect(result.current.dimensions).toEqual(attributes.slice(0, 20))
            expect(result.current.isFetchingMore).toBe(false)

            act(() => result.current.loadMore())
            expect(result.current.dimensions).toEqual(attributes)
            expect(result.current.hasMore).toBe(false)
        })

        it('goes back to the first 10 on a new search', async () => {
            const { store } = setup({ respond: respondWith() })
            const { result } = renderFetchedOnceList({ store })
            await settle()
            act(() => result.current.loadMore())

            act(() => {
                store.dispatch(setSearchTerm('attribute'))
            })

            expect(result.current.dimensions).toEqual(attributes.slice(0, 10))
        })

        it('fetches on mount when the filter leaves the list out, and shows the items once it is cleared', async () => {
            const { store, requests } = setup({
                respond: respondWith(),
                filter: 'DATA_ELEMENT',
            })
            const { result } = renderFetchedOnceList({ store })
            await settle()

            expect(requests).toHaveLength(1)
            expect(result.current.isDisabledByFilter).toBe(true)
            expect(result.current.dimensions).toEqual([])

            act(() => {
                store.dispatch(clearFilter())
            })

            expect(result.current.dimensions).toEqual(attributes.slice(0, 10))
            expect(requests).toHaveLength(1)
        })

        it('filters by the search made while the fetch was in flight', async () => {
            const { store } = setup({ respond: respondWith() })
            const { result } = renderFetchedOnceList({ store })

            act(() => {
                store.dispatch(setSearchTerm('attribute 2'))
            })
            await settle()

            expect(ids(result.current.dimensions)).toEqual([
                'tet1.attr-20',
                'tet1.attr-21',
                'tet1.attr-22',
                'tet1.attr-23',
                'tet1.attr-24',
                'tet1.attr-25',
            ])
        })

        it('reports isEntireListEmpty when nothing was fetched and there are no fixed items, also during a search', async () => {
            const { store } = setup({
                respond: respondWith([]),
                searchTerm: 'name',
            })
            const { result } = renderFetchedOnceList({ store })
            await settle()

            expect(result.current.isEntireListEmpty).toBe(true)
        })

        it('reports a failed fetch and fetches again on the next search', async () => {
            let shouldFail = true
            const { store, requests } = setup({
                respond: () => {
                    if (shouldFail) {
                        throw new Error('Failed to fetch attributes')
                    }
                    return toResponse(attributes)
                },
            })
            const { result } = renderFetchedOnceList({ store })
            await settle()

            expect(result.current.error?.message).toBe(
                'Failed to fetch attributes'
            )

            shouldFail = false
            act(() => {
                store.dispatch(setSearchTerm('attribute 1'))
            })
            await settle()

            expect(requests).toHaveLength(2)
            expect(result.current.error).toBeUndefined()
            expect(result.current.dimensions).toEqual(attributes.slice(9, 19))
        })
    })
})

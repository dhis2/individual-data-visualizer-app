import { api } from '@api/api'
import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import { configureStore } from '@reduxjs/toolkit'
import {
    clearFilter,
    dimensionSelectionSlice,
    getAllDimensionListLoadErrors,
    isAnyDimensionListLoading,
    setFilter,
    setSearchTerm,
} from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import type { setupStore } from '@test-utils/setup-store'
import { act } from '@testing-library/react'
import type {
    DataSourceFilter,
    DimensionMetadataItem,
    DimensionType,
    SingleQuery,
} from '@types'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDimensionList } from '..'
import type { DimensionListBaseQuery } from '../query-helpers'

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

const API_DELAY = 10
/* RTK Query takes a few more ticks than the engine itself to store a
 * response. */
const SETTLE_TIME = 50

const createDimension = (
    id: string,
    dimensionType: DimensionType = 'DATA_ELEMENT',
    name = id
): DimensionMetadataItem => ({
    id,
    dimensionId: id,
    name,
    dimensionType,
})

const createPage = (
    dimensions: DimensionMetadataItem[],
    page = 1,
    pageCount = 1
) => ({
    dimensions,
    pager: { page, pageCount, pageSize: 10, total: dimensions.length },
})

type Respond = (query: SingleQuery) => unknown

const setup = ({
    respond,
    searchTerm = '',
    filter = null,
}: {
    respond: Respond
    searchTerm?: string
    filter?: DataSourceFilter | null
}) => {
    const requests: SingleQuery[] = []
    const engine = {
        query: vi.fn(async ({ data }: { data: SingleQuery }) => {
            requests.push(data)
            await new Promise((resolve) => setTimeout(resolve, API_DELAY))
            return { data: respond(data) }
        }),
    }
    const store = configureStore({
        reducer: {
            [api.reducerPath]: api.reducer,
            dimensionSelection: dimensionSelectionSlice.reducer,
        },
        preloadedState: {
            dimensionSelection: {
                ...dimensionSelectionSlice.getInitialState(),
                searchTerm,
                filter,
            },
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                thunk: { extraArgument: { engine } },
                serializableCheck: false,
            }).concat(api.middleware),
    })
    return { store, requests }
}

type TestStore = ReturnType<typeof setup>['store']

/* The hook only needs the api and dimensionSelection reducers. */
const asAppStore = (store: TestStore) =>
    store as unknown as ReturnType<typeof setupStore>

const settle = () => act(() => vi.advanceTimersByTimeAsync(SETTLE_TIME))

const getPage = (query: SingleQuery) => (query.params as { page?: number }).page

const getFilterParam = (query: SingleQuery) =>
    (query.params as { filter?: string[] }).filter

const ids = (dimensions: DimensionMetadataItem[]) =>
    dimensions.map(({ id }) => id)

describe('useDimensionList', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    describe('a paged list', () => {
        const baseQuery: DimensionListBaseQuery = {
            resource: 'analytics/events/query/dimensions',
            params: { paging: true },
        }
        const dataElement = createDimension('de-1')
        const category = createDimension('cat-1', 'CATEGORY')

        const renderList = ({
            store,
            query = baseQuery,
            dimensionTypes = STAGE_DIMENSION_TYPES,
            fixedDimensions,
        }: {
            store: TestStore
            query?: DimensionListBaseQuery
            dimensionTypes?: readonly DimensionType[]
            fixedDimensions?: DimensionMetadataItem[]
        }) =>
            renderHookWithReduxStoreProvider(
                () =>
                    useDimensionList({
                        dimensionListKey: 'event-program-indicators',
                        baseQuery: query,
                        dimensionTypes,
                        fixedDimensions,
                    }),
                asAppStore(store)
            )

        it('fetches the first page for every type of the list', async () => {
            const { store, requests } = setup({
                respond: () => createPage([dataElement, category]),
            })
            const { result } = renderList({ store })

            expect(result.current.isLoading).toBe(true)
            await settle()

            expect(result.current.isLoading).toBe(false)
            expect(ids(result.current.dimensions)).toEqual(['de-1', 'cat-1'])
            expect(requests).toHaveLength(1)
            expect(getPage(requests[0])).toBe(1)
            expect(getFilterParam(requests[0])).toEqual([
                'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
                'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
            ])
        })

        it('puts the fixed items in front', async () => {
            const fixed = createDimension('ou', 'ORGANISATION_UNIT')
            const { store } = setup({
                respond: () => createPage([dataElement]),
            })
            const { result } = renderList({ store, fixedDimensions: [fixed] })
            await settle()

            expect(ids(result.current.dimensions)).toEqual(['ou', 'de-1'])
        })

        it('keys the items by the stage the query asks for', async () => {
            const { store } = setup({
                respond: () => createPage([category]),
            })
            const { result } = renderList({
                store,
                query: {
                    ...baseQuery,
                    params: { paging: true, programStageId: 'stage-1' },
                },
            })
            await settle()

            expect(ids(result.current.dimensions)).toEqual(['stage-1.cat-1'])
        })

        it('appends the next page on loadMore and has no more after the last page', async () => {
            const { store, requests } = setup({
                respond: (query) =>
                    createPage(
                        [createDimension(`de-p${getPage(query)}`)],
                        getPage(query),
                        2
                    ),
            })
            const { result } = renderList({ store })
            await settle()
            expect(result.current.hasMore).toBe(true)

            act(() => result.current.loadMore())
            await settle()

            expect(ids(result.current.dimensions)).toEqual(['de-p1', 'de-p2'])
            expect(result.current.hasMore).toBe(false)
            expect(result.current.isFetchingMore).toBe(false)
            expect(requests.map(getPage)).toEqual([1, 2])
        })

        it('keeps the previous list while a search loads, then shows the results', async () => {
            const fixed = createDimension(
                'fixed',
                'ORGANISATION_UNIT',
                'Org unit'
            )
            const { store, requests } = setup({
                respond: (query) =>
                    getFilterParam(query)?.includes('displayName:ilike:malaria')
                        ? createPage([createDimension('malaria')])
                        : createPage([dataElement]),
            })
            const { result } = renderList({ store, fixedDimensions: [fixed] })
            await settle()

            act(() => {
                store.dispatch(setSearchTerm('malaria'))
            })

            expect(ids(result.current.dimensions)).toEqual(['fixed', 'de-1'])
            expect(result.current.resolvedSearchTerm).toBe('')

            await settle()

            expect(ids(result.current.dimensions)).toEqual(['malaria'])
            expect(result.current.resolvedSearchTerm).toBe('malaria')
            expect(requests).toHaveLength(2)
        })

        it('goes back to the first page on a new search', async () => {
            const { store, requests } = setup({
                respond: (query) =>
                    createPage(
                        [createDimension(`p${getPage(query)}`)],
                        getPage(query),
                        3
                    ),
            })
            const { result } = renderList({ store })
            await settle()
            act(() => result.current.loadMore())
            await settle()

            act(() => {
                store.dispatch(setSearchTerm('p'))
            })
            await settle()

            expect(ids(result.current.dimensions)).toEqual(['p1'])
            expect(requests.map(getPage)).toEqual([1, 2, 1])
        })

        it('shows an earlier search again without a request', async () => {
            const { store, requests } = setup({
                respond: () => createPage([dataElement]),
            })
            const { result } = renderList({ store })
            await settle()
            act(() => {
                store.dispatch(setSearchTerm('malaria'))
            })
            await settle()

            act(() => {
                store.dispatch(setSearchTerm(''))
            })

            expect(ids(result.current.dimensions)).toEqual(['de-1'])
            expect(result.current.resolvedSearchTerm).toBe('')
            expect(requests).toHaveLength(2)
        })

        it('shows the first page of an earlier search again, and its next page on loadMore without a request', async () => {
            const createFullPage = (page = 1) =>
                createPage(
                    Array.from({ length: 10 }, (_, index) =>
                        createDimension(`p${page}-${index}`)
                    ),
                    page,
                    2
                )
            const { store, requests } = setup({
                respond: (query) => createFullPage(getPage(query)),
            })
            const { result } = renderList({ store })
            await settle()
            act(() => result.current.loadMore())
            await settle()
            expect(result.current.dimensions).toHaveLength(20)

            act(() => {
                store.dispatch(setSearchTerm('p'))
            })
            await settle()
            act(() => {
                store.dispatch(setSearchTerm(''))
            })

            expect(result.current.dimensions).toEqual(
                createFullPage(1).dimensions
            )
            expect(result.current.hasMore).toBe(true)

            act(() => result.current.loadMore())

            expect(result.current.dimensions).toHaveLength(20)
            expect(result.current.hasMore).toBe(false)
            expect(requests.map(getPage)).toEqual([1, 2, 1])
        })

        it('keeps the list of the previous filter until the page for the new filter arrives', async () => {
            const fixedDataElement = createDimension('fixed-de')
            const fixedCategory = createDimension('fixed-cat', 'CATEGORY')
            const { store, requests } = setup({
                respond: (query) =>
                    getFilterParam(query)?.[0] === 'dimensionType:eq:CATEGORY'
                        ? createPage([category])
                        : createPage([dataElement, category]),
            })
            const { result } = renderList({
                store,
                fixedDimensions: [fixedDataElement, fixedCategory],
            })
            await settle()

            act(() => {
                store.dispatch(setFilter('CATEGORY'))
            })

            expect(ids(result.current.dimensions)).toEqual([
                'fixed-de',
                'fixed-cat',
                'de-1',
                'cat-1',
            ])

            await settle()

            expect(ids(result.current.dimensions)).toEqual([
                'fixed-cat',
                'cat-1',
            ])
            expect(getFilterParam(requests[1])).toEqual([
                'dimensionType:eq:CATEGORY',
            ])
        })

        it('applies a filter that needs no new request straight away', async () => {
            const fixedIndicator = createDimension('pi', 'PROGRAM_INDICATOR')
            const { store, requests } = setup({
                respond: () => createPage([dataElement]),
            })
            const { result } = renderList({
                store,
                dimensionTypes: ['DATA_ELEMENT'],
                fixedDimensions: [fixedIndicator],
            })
            await settle()

            act(() => {
                store.dispatch(setFilter('DATA_ELEMENT'))
            })

            expect(ids(result.current.dimensions)).toEqual(['de-1'])
            expect(requests).toHaveLength(1)
        })

        it('hides the fetched items for a filter outside its types, and shows them again without a request', async () => {
            const fixedIndicator = createDimension('pi', 'PROGRAM_INDICATOR')
            const { store, requests } = setup({
                respond: () => createPage([dataElement]),
            })
            const { result } = renderList({
                store,
                fixedDimensions: [fixedIndicator],
            })
            await settle()

            act(() => {
                store.dispatch(setFilter('PROGRAM_INDICATOR'))
            })

            expect(ids(result.current.dimensions)).toEqual(['pi'])
            expect(result.current.hasMore).toBe(false)

            act(() => {
                store.dispatch(clearFilter())
            })

            expect(ids(result.current.dimensions)).toEqual(['pi', 'de-1'])
            await settle()
            expect(requests).toHaveLength(1)
        })

        it('searches only the fixed items while the filter is outside its types', async () => {
            const fixedIndicators = [
                createDimension('pi-1', 'PROGRAM_INDICATOR', 'Malaria cases'),
                createDimension('pi-2', 'PROGRAM_INDICATOR', 'Births'),
            ]
            const { store, requests } = setup({
                respond: () => createPage([dataElement]),
                filter: 'PROGRAM_INDICATOR',
            })
            const { result } = renderList({
                store,
                fixedDimensions: fixedIndicators,
            })

            act(() => {
                store.dispatch(setSearchTerm('malaria'))
            })
            await settle()

            expect(ids(result.current.dimensions)).toEqual(['pi-1'])
            expect(requests).toHaveLength(0)
        })

        describe('isEntireListEmpty', () => {
            const fetchEmptyList = async ({
                dimensionTypes = ['DATA_ELEMENT'],
                fixedDimensions,
                searchTerm,
                filter,
            }: {
                dimensionTypes?: readonly DimensionType[]
                fixedDimensions?: DimensionMetadataItem[]
                searchTerm?: string
                filter?: DataSourceFilter
            } = {}) => {
                const { store } = setup({
                    respond: () => createPage([]),
                    searchTerm,
                    filter,
                })
                const { result } = renderList({
                    store,
                    dimensionTypes,
                    fixedDimensions,
                })
                await settle()
                return result.current
            }

            it('is true when an empty list was fetched without search or filter', async () => {
                expect((await fetchEmptyList()).isEntireListEmpty).toBe(true)
            })

            it('is true when the filter is the only type of the list', async () => {
                expect(
                    (await fetchEmptyList({ filter: 'DATA_ELEMENT' }))
                        .isEntireListEmpty
                ).toBe(true)
            })

            it('is false when the filter leaves out some types of the list', async () => {
                const list = await fetchEmptyList({
                    dimensionTypes: STAGE_DIMENSION_TYPES,
                    filter: 'DATA_ELEMENT',
                })
                expect(list.isEntireListEmpty).toBe(false)
            })

            it('is false when an empty list was fetched with a search', async () => {
                expect(
                    (await fetchEmptyList({ searchTerm: 'malaria' }))
                        .isEntireListEmpty
                ).toBe(false)
            })

            it('is false when the list has fixed dimensions', async () => {
                const list = await fetchEmptyList({
                    fixedDimensions: [createDimension('fixed')],
                })
                expect(list.isEntireListEmpty).toBe(false)
            })

            it('stays true and fetches nothing more on a search', async () => {
                const { store, requests } = setup({
                    respond: () => createPage([]),
                })
                const { result } = renderList({ store })
                await settle()

                act(() => {
                    store.dispatch(setSearchTerm('malaria'))
                })
                await settle()

                expect(result.current.isEntireListEmpty).toBe(true)
                expect(requests).toHaveLength(1)
            })

            it('answers a search at once, without a request, when only the fixed items have data', async () => {
                const { store, requests } = setup({
                    respond: () => createPage([]),
                })
                const { result } = renderList({
                    store,
                    fixedDimensions: [
                        createDimension('fixed', 'PERIOD', 'Event date'),
                    ],
                })
                await settle()

                act(() => {
                    store.dispatch(setSearchTerm('date'))
                })

                expect(result.current.searchResults).toBe('found')
                expect(ids(result.current.dimensions)).toEqual(['fixed'])
                expect(result.current.isEntireListEmpty).toBe(false)
                expect(requests).toHaveLength(1)
            })
        })

        describe('searchResults', () => {
            it('is pending while the list waits for its response', () => {
                const { store } = setup({
                    respond: () => createPage([dataElement]),
                    searchTerm: 'de',
                })
                const { result } = renderList({ store })

                expect(result.current.searchResults).toBe('pending')
            })

            it('is found when the search has results in the list', async () => {
                const { store } = setup({
                    respond: () => createPage([dataElement]),
                    searchTerm: 'de',
                })
                const { result } = renderList({ store })
                await settle()

                expect(result.current.searchResults).toBe('found')
            })

            it('is notFound when the search has no results in the list', async () => {
                const { store } = setup({
                    respond: () => createPage([]),
                    searchTerm: 'de',
                })
                const { result } = renderList({ store })
                await settle()

                expect(result.current.searchResults).toBe('notFound')
            })

            it('is pending while the list still shows the results of an earlier search', async () => {
                const { store } = setup({
                    respond: () => createPage([dataElement]),
                    searchTerm: 'de',
                })
                const { result } = renderList({ store })
                await settle()

                act(() => {
                    store.dispatch(setSearchTerm('de-1'))
                })

                expect(result.current.searchResults).toBe('pending')
            })
        })

        it('reports a failed fetch, also in the store', async () => {
            const { store } = setup({
                respond: () => {
                    throw new Error('Failed to fetch dimensions')
                },
            })
            const { result } = renderList({ store })
            await settle()

            expect(result.current.error?.message).toBe(
                'Failed to fetch dimensions'
            )
            expect(result.current.isEntireListEmpty).toBe(false)
            expect(getAllDimensionListLoadErrors(store.getState())).toEqual([
                {
                    listKey: 'event-program-indicators',
                    error: result.current.error,
                },
            ])
        })

        it('marks the list as loading in the store while it fetches', async () => {
            const { store } = setup({
                respond: () => createPage([dataElement]),
            })
            const { unmount } = renderList({ store })

            expect(isAnyDimensionListLoading(store.getState())).toBe(true)
            await settle()
            expect(isAnyDimensionListLoading(store.getState())).toBe(false)

            unmount()
            expect(
                store.getState().dimensionSelection.dimensionListLoadingStates
            ).toEqual({})
        })

        it('reports when the filter is outside the types of the list and its fixed items', async () => {
            const { store } = setup({
                respond: () => createPage([dataElement]),
            })
            const { result } = renderList({
                store,
                fixedDimensions: [createDimension('ou', 'ORGANISATION_UNIT')],
            })
            await settle()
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

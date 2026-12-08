import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import {
    dimensionSelectionSlice,
    setSearchTerm,
    setFilter,
    clearFilter,
} from '@store/dimensions-selection-slice'
import * as dimensionSelectionActions from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { setupStore } from '@test-utils/setup-store'
import { act } from '@testing-library/react'
import type { DimensionMetadataItem, DimensionType, SingleQuery } from '@types'
import { vi, describe, it, expect, beforeEach, afterEach } from 'vitest'
import { useDimensionList, type Transformer } from '..'
import type { DimensionListBaseQuery } from '../query-helpers'

// ===== MOCK SETUP =====
let mockApiResponse: unknown = null
let mockApiError: Error | null = null
let mockApiDelay = 10 // Default delay in ms
let mockInitiateCallCount = 0
let lastInitiateQuery: SingleQuery | null = null
let allInitiateQueries: SingleQuery[] = []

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

// Mock the API
vi.mock('@api/api', () => {
    const createUnwrapPromise = async () => {
        // Use setTimeout with fake timers - will be controlled by vi.advanceTimersByTimeAsync
        await new Promise((resolve) => setTimeout(resolve, mockApiDelay))
        if (mockApiError) {
            throw mockApiError
        }
        return mockApiResponse || {}
    }

    const mockQueryInitiate = vi.fn((query: SingleQuery) => {
        mockInitiateCallCount++
        lastInitiateQuery = query
        allInitiateQueries.push(structuredClone(query))

        return () => ({
            unwrap: vi.fn(createUnwrapPromise),
        })
    })

    return {
        api: {
            injectEndpoints: vi.fn(),
            enhanceEndpoints: vi.fn(),
            reducerPath: 'api',
            endpoints: {
                query: {
                    initiate: mockQueryInitiate,
                },
                mutate: {
                    initiate: vi.fn(),
                },
            },
            internalActions: {},
            util: {},
            reducer: vi.fn((state = {}) => state),
            middleware: vi.fn(
                () =>
                    (next: (action: unknown) => unknown) =>
                    (action: unknown) =>
                        next(action)
            ),
            usePrefetch: vi.fn(),
            useQueryQuery: vi.fn(),
            useLazyQueryQuery: vi.fn(),
            useMutateMutation: vi.fn(),
        },
    }
})

// ===== HELPER FUNCTIONS =====
const createDimension = (
    overrides?: Partial<DimensionMetadataItem>
): DimensionMetadataItem => ({
    id: 'test-id',
    dimensionId: 'test-id',
    name: 'Test Dimension',
    dimensionType: 'DATA_ELEMENT',
    dimensionItemType: 'DATA_ELEMENT',
    valueType: 'TEXT',
    ...overrides,
})

// ===== HOOK TESTS WITH FAKE TIMERS =====

describe('useDimensionList - Fake Timers with Real Redux Store', () => {
    beforeEach(() => {
        // Enable fake timers
        vi.useFakeTimers()

        mockApiResponse = null
        mockApiError = null
        mockApiDelay = 10
        mockInitiateCallCount = 0
        lastInitiateQuery = null
        allInitiateQueries = []
    })

    afterEach(() => {
        // Restore real timers
        vi.useRealTimers()
    })

    // ===== TEST DATA =====
    const mockDimension: DimensionMetadataItem = {
        id: 'test-id',
        dimensionId: 'test-id',
        name: 'Test Dimension',
        dimensionType: 'DATA_ELEMENT',
        valueType: 'TEXT',
    }

    const mockApiDimension: DimensionMetadataItem = {
        id: 'api-id-1',
        dimensionId: 'api-id-1',
        name: 'API Dimension 1',
        dimensionType: 'DATA_ELEMENT',
        dimensionItemType: 'DATA_ELEMENT',
        valueType: 'TEXT',
    }

    const baseQuery: DimensionListBaseQuery = {
        resource: 'dimensions',
        params: { paging: true },
    }
    const DATA_ELEMENT_TYPES: DimensionType[] = ['DATA_ELEMENT']

    // ===== HELPER FUNCTIONS =====
    /**
     * Helper to create a Redux store with dimensionSelection preloaded state
     */
    const createStoreWithPreloadedState = (
        overrides?: Partial<typeof dimensionSelectionSlice.reducer>
    ) => {
        return setupStore(
            {
                dimensionSelection: dimensionSelectionSlice.reducer,
            },
            {
                dimensionSelection: {
                    dataSourceId: null,
                    searchTerm: '',
                    filter: null,
                    dimensionCardCollapsedStates: {},
                    dimensionSubsectionCollapsedStates: {},
                    dimensionListLoadingStates: {},
                    multiSelectedDimensionIds: [],
                    ...overrides,
                },
            }
        )
    }

    /**
     * Helper to render a hook with the Redux store provider and advance timers
     * for initial mount + API delay
     */
    const renderHookAndWaitForInitialLoad = async (
        hook: () => ReturnType<typeof useDimensionList>,
        store: ReturnType<typeof setupStore>
    ) => {
        const view = renderHookWithReduxStoreProvider(hook, store)

        // Advance timers to complete initial fetch (mount effect + API delay)
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        return view
    }

    // ===== BASIC HOOK TESTS =====

    it('returns initial dimensions', async () => {
        const fixedDimensions = [mockDimension]
        const store = createStoreWithPreloadedState()

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                }),
            store
        )

        expect(result.current.dimensions).toEqual(fixedDimensions)
        expect(result.current.isLoading).toBe(false)
        expect(result.current.hasMore).toBe(false)
        expect(result.current.loadMore).toBeDefined()
        expect(mockInitiateCallCount).toBe(0)
    })

    it('returns empty array without fixedDimensions', async () => {
        const store = createStoreWithPreloadedState()

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                }),
            store
        )

        expect(result.current.dimensions).toEqual([])
        expect(mockInitiateCallCount).toBe(0)
    })

    it('fetches when filter matches dimension type in query', async () => {
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({
            filter: 'DATA_ELEMENT',
        })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Verify final state after fetch completes
        expect(result.current.isLoading).toBe(false)
        expect(result.current.dimensions).toEqual([mockApiDimension])

        expect(mockInitiateCallCount).toBeGreaterThan(0)
        expect(lastInitiateQuery).not.toBeNull()
        expect(lastInitiateQuery?.resource).toBe('dimensions')
        expect(lastInitiateQuery?.params?.filter).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
        ])
    })

    it('does not fetch when filter does not match dimension type in query', async () => {
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({
            filter: 'PROGRAM_INDICATOR',
        })

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        expect(result.current.isLoading).toBe(false)
        expect(result.current.dimensions).toEqual([])
        expect(mockInitiateCallCount).toBe(0)
    })

    it('search triggers fetch when filter matches dimension type', async () => {
        // Setup API response
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Create real Redux store
        const store = setupStore(
            {
                dimensionSelection: dimensionSelectionSlice.reducer,
            },
            {
                dimensionSelection: {
                    dataSourceId: null,
                    searchTerm: '',
                    filter: 'DATA_ELEMENT',
                    dimensionCardCollapsedStates: {},
                    dimensionSubsectionCollapsedStates: {},
                    dimensionListLoadingStates: {},
                    multiSelectedDimensionIds: [],
                },
            }
        )

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Advance timers to complete initial fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        // Initial fetch should be complete
        expect(result.current.isLoading).toBe(false)

        const initialCallCount = mockInitiateCallCount

        // Update search term by dispatching to real Redux store
        act(() => {
            store.dispatch(setSearchTerm('test'))
        })

        // Wait for search-triggered fetch (API delay)
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        // Verify a new fetch was triggered
        expect(mockInitiateCallCount).toBe(initialCallCount + 1)
        expect(lastInitiateQuery).not.toBeNull()
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:test'
        )
    })

    it('search does NOT trigger fetch when filter does NOT match dimension type', async () => {
        // Setup initial dimensions
        const fixedDimensions: DimensionMetadataItem[] = [
            {
                id: 'test-id-1',
                dimensionId: 'test-id-1',
                name: 'Test Dimension One',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'TEXT',
            },
            {
                id: 'test-id-2',
                dimensionId: 'test-id-2',
                name: 'Another Dimension',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'TEXT',
            },
        ]

        // Create store with PROGRAM_INDICATOR filter (not one of the list types)
        const store = createStoreWithPreloadedState({
            filter: 'PROGRAM_INDICATOR',
        })

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // No API call expected because filter doesn't match
        expect(mockInitiateCallCount).toBe(0)
        // Initial dimensions should be filtered client-side by filter (none match)
        expect(result.current.dimensions).toEqual([])

        // Update search term
        act(() => {
            store.dispatch(setSearchTerm('Test'))
        })

        // Still no API call (no need to advance timers - no fetch should happen)
        expect(mockInitiateCallCount).toBe(0)
        // Dimensions filtered client-side by search term (none match because filter already removed them)
        expect(result.current.dimensions).toEqual([])
    })

    it('loadMore function works and accumulates dimensions', async () => {
        // Setup API response for page 1 (hasMore true)
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 2, pageSize: 50, total: 100 },
        }

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })
        )

        expect(lastInitiateQuery?.params?.page).toBe(1)
        expect(result.current.hasMore).toBe(true)
        expect(result.current.dimensions).toEqual([mockApiDimension])

        // Setup API response for page 2 (hasMore false - last page)
        const secondDimension = {
            ...mockApiDimension,
            id: 'api-id-2',
            name: 'API Dimension 2',
        }
        mockApiResponse = {
            dimensions: [secondDimension],
            pager: { page: 2, pageCount: 2, pageSize: 50, total: 100 },
        }

        // Load more
        act(() => {
            result.current.loadMore()
        })

        // Wait for API delay + sufficient time for debounce to settle
        // loadMore triggers fetch immediately (no 300ms delay like search does)
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay + 350))

        expect(mockInitiateCallCount).toBe(2)
        expect(lastInitiateQuery?.params?.page).toBe(2)
        expect(result.current.hasMore).toBe(false)
        expect(result.current.isLoading).toBe(false)
        // Note: Not checking isFetchingMore here - behavior depends on exact timing
        // Dedicated tests below cover isFetchingMore timing scenarios
        expect(result.current.dimensions).toEqual([
            mockApiDimension,
            secondDimension,
        ])
    })

    it('combines filtered fixedDimensions with fetched results during search', async () => {
        // Setup initial dimensions (client-side data)
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({
                id: 'initial-1',
                name: 'Test Initial Item',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: 'initial-2',
                name: 'Another Initial Item',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: 'initial-3',
                name: 'Different Item',
                dimensionType: 'DATA_ELEMENT',
            }),
        ]

        // Setup initial fetch response (page 1, no search)
        const fetchedDimension1 = createDimension({
            id: 'fetched-1',
            name: 'Fetched Dimension 1',
        })
        mockApiResponse = {
            dimensions: [fetchedDimension1],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Verify initial state: fixedDimensions + fetchedDimensions
        expect(result.current.dimensions).toEqual([
            ...fixedDimensions,
            fetchedDimension1,
        ])

        // Setup search response
        const searchFetchedDimension = createDimension({
            id: 'search-fetched-1',
            name: 'Test Search Result',
        })
        mockApiResponse = {
            dimensions: [searchFetchedDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Apply search for "Test"
        act(() => {
            store.dispatch(setSearchTerm('Test'))
        })

        // Wait for search fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        // Verify search results combine:
        // 1. Client-side filtered fixedDimensions (only "Test Initial Item" matches)
        // 2. Server-side filtered fetched results
        expect(result.current.dimensions).toEqual([
            fixedDimensions[0], // "Test Initial Item" matches "Test"
            searchFetchedDimension, // "Test Search Result" from API
        ])

        // Verify API was called with search filter
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:Test'
        )
    })

    it('filters combined fixedDimensions and fetched results by dimensionType', async () => {
        // Setup initial dimensions with mixed dimension types
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({
                id: 'initial-de-1',
                name: 'Initial Data Element',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: 'initial-pi-1',
                name: 'Initial Program Indicator',
                dimensionType: 'PROGRAM_INDICATOR',
                valueType: 'NUMBER',
            }),
            createDimension({
                id: 'initial-de-2',
                name: 'Another Data Element',
                dimensionType: 'DATA_ELEMENT',
            }),
        ]

        // Setup fetched dimensions (of the list type DATA_ELEMENT)
        const fetchedDimension1 = createDimension({
            id: 'fetched-de-1',
            name: 'Fetched Data Element',
            dimensionType: 'DATA_ELEMENT',
        })
        mockApiResponse = {
            dimensions: [fetchedDimension1],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: null })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Verify initial state with no filter: all fixedDimensions + fetchedDimensions
        expect(result.current.dimensions).toEqual([
            ...fixedDimensions,
            fetchedDimension1,
        ])

        // Apply DATA_ELEMENT filter
        act(() => {
            store.dispatch(setFilter('DATA_ELEMENT'))
        })

        // Only DATA_ELEMENT items should be shown (both fixed and fetched)
        expect(result.current.dimensions).toEqual([
            fixedDimensions[0],
            fixedDimensions[2],
            fetchedDimension1,
        ])

        // Apply PROGRAM_INDICATOR filter
        act(() => {
            store.dispatch(setFilter('PROGRAM_INDICATOR'))
        })

        // Only PROGRAM_INDICATOR items should be shown
        // No new fetch happens because the filter is not one of the list types
        expect(result.current.dimensions).toEqual([fixedDimensions[1]])

        // Apply filter that matches no items
        act(() => {
            store.dispatch(setFilter('CATEGORY'))
        })

        // No dimensions match CATEGORY filter
        expect(result.current.dimensions).toEqual([])

        // Remove filter (set to null)
        act(() => {
            store.dispatch(clearFilter())
        })

        // Should show all items again
        expect(result.current.dimensions).toEqual([
            ...fixedDimensions,
            fetchedDimension1,
        ])
    })

    it('clears search term and refetches original data', async () => {
        // Setup initial fetch
        const initialFetchedDimension = createDimension({
            id: 'initial-fetched',
            name: 'Initial Fetched',
        })
        mockApiResponse = {
            dimensions: [initialFetchedDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        expect(result.current.dimensions).toEqual([initialFetchedDimension])

        // Setup search response
        const searchDimension = createDimension({
            id: 'search-result',
            name: 'Search Result',
        })
        mockApiResponse = {
            dimensions: [searchDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Apply search
        act(() => {
            store.dispatch(setSearchTerm('search'))
        })

        // Wait for search fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([searchDimension])

        // Setup response for cleared search (back to original)
        const clearedSearchDimension = createDimension({
            id: 'cleared-search',
            name: 'Cleared Search Result',
        })
        mockApiResponse = {
            dimensions: [clearedSearchDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Clear search term (set to empty string)
        act(() => {
            store.dispatch(setSearchTerm(''))
        })

        // Wait for refetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        // Verify refetch occurred with cleared search
        expect(result.current.dimensions).toEqual([clearedSearchDimension])
        expect(lastInitiateQuery?.params?.filter).not.toContain(
            'displayName:ilike:'
        )
    })

    it('works without baseQuery using only fixedDimensions', async () => {
        const fixedDimensions: DimensionMetadataItem[] = [
            {
                id: 'initial-1',
                dimensionId: 'initial-1',
                name: 'Initial Item 1',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'TEXT',
            },
            {
                id: 'initial-2',
                dimensionId: 'initial-2',
                name: 'Initial Item 2',
                dimensionType: 'PROGRAM_INDICATOR',
                valueType: 'NUMBER',
            },
        ]

        const store = createStoreWithPreloadedState()

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    // No baseQuery provided
                }),
            store
        )

        // Should show all fixedDimensions, no fetch should occur
        expect(result.current.dimensions).toEqual(fixedDimensions)
        expect(result.current.isLoading).toBe(false)
        expect(result.current.hasMore).toBe(false)
        expect(mockInitiateCallCount).toBe(0)

        // Apply filter - should filter client-side only
        act(() => {
            store.dispatch(setFilter('DATA_ELEMENT'))
        })

        expect(result.current.dimensions).toEqual([fixedDimensions[0]])
        expect(mockInitiateCallCount).toBe(0)

        // Apply search - should filter client-side only
        act(() => {
            store.dispatch(setSearchTerm('Item 2'))
        })

        // No fetch should occur (no baseQuery)
        expect(mockInitiateCallCount).toBe(0)
        // But should filter by search term
        expect(result.current.dimensions).toEqual([])

        // Clear filter to see search-filtered results
        act(() => {
            store.dispatch(clearFilter())
        })

        expect(result.current.dimensions).toEqual([fixedDimensions[1]])
    })

    it('handles loadMore followed by filter change', async () => {
        // Setup page 1 with hasMore
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 3, pageSize: 50, total: 150 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Initial fetch is complete
        expect(result.current.isLoading).toBe(false)
        expect(result.current.hasMore).toBe(true)

        // Setup page 2
        const secondDimension = {
            ...mockApiDimension,
            id: 'api-id-2',
            name: 'API Dimension 2',
        }
        mockApiResponse = {
            dimensions: [secondDimension],
            pager: { page: 2, pageCount: 3, pageSize: 50, total: 150 },
        }

        // Load more (page 2)
        act(() => {
            result.current.loadMore()
        })

        // Wait for loadMore fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.isLoading).toBe(false)
        expect(result.current.dimensions).toEqual([
            mockApiDimension,
            secondDimension,
        ])

        expect(mockInitiateCallCount).toBe(2)
        const callCountAfterLoadMore = mockInitiateCallCount

        // Change filter to non-matching
        act(() => {
            store.dispatch(setFilter('PROGRAM_INDICATOR'))
        })

        // DATA_ELEMENT dimensions should be filtered out by PROGRAM_INDICATOR filter
        expect(mockInitiateCallCount).toBe(callCountAfterLoadMore)
        expect(result.current.dimensions).toEqual([])
        expect(result.current.hasMore).toBe(false)
    })

    it('handles loadMore followed by search term change', async () => {
        // Setup page 1
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 3, pageSize: 50, total: 150 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Initial fetch is complete
        expect(result.current.isLoading).toBe(false)
        expect(result.current.dimensions).toEqual([mockApiDimension])

        // Setup page 2
        const secondDimension = {
            ...mockApiDimension,
            id: 'api-id-2',
            name: 'API Dimension 2',
        }
        mockApiResponse = {
            dimensions: [secondDimension],
            pager: { page: 2, pageCount: 3, pageSize: 50, total: 150 },
        }

        // Load more
        act(() => {
            result.current.loadMore()
        })

        // Wait for loadMore fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([
            mockApiDimension,
            secondDimension,
        ])

        // Setup new search results (page 1)
        const searchDimension = {
            ...mockApiDimension,
            id: 'search-id',
            name: 'Search Result',
        }
        mockApiResponse = {
            dimensions: [searchDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Change search term - should reset to page 1 and clear previous data
        act(() => {
            store.dispatch(setSearchTerm('search'))
        })

        // Wait for search fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        // Verify data was reset and only search results are shown
        expect(result.current.dimensions).toEqual([searchDimension])
        expect(lastInitiateQuery?.params?.page).toBe(1)
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:search'
        )
    })

    it('handles search followed by loadMore', async () => {
        // Setup initial fetch response (no search)
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Initial fetch is complete
        expect(result.current.isLoading).toBe(false)

        // Setup page 1 of search results
        const searchDimension1 = {
            ...mockApiDimension,
            id: 'search-id-1',
            name: 'Search Result 1',
        }
        mockApiResponse = {
            dimensions: [searchDimension1],
            pager: { page: 1, pageCount: 2, pageSize: 50, total: 100 },
        }

        // Apply search
        act(() => {
            store.dispatch(setSearchTerm('test'))
        })

        // Wait for search fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([searchDimension1])

        // Verify search filter was applied
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:test'
        )
        expect(result.current.hasMore).toBe(true)

        // Setup page 2 of search results with SLOW response
        mockApiDelay = 600 // Slow response to ensure loading state is visible
        const searchDimension2 = {
            ...mockApiDimension,
            id: 'search-id-2',
            name: 'Search Result 2',
        }
        mockApiResponse = {
            dimensions: [searchDimension2],
            pager: { page: 2, pageCount: 2, pageSize: 50, total: 100 },
        }

        // Load more
        act(() => {
            result.current.loadMore()
        })

        // Wait 249ms (just before SHOW_DELAY of 250ms)
        await act(() => vi.advanceTimersByTimeAsync(249))
        expect(result.current.isFetchingMore).toBe(false)

        // Wait 1ms more (total 250ms, SHOW_DELAY expires)
        await act(() => vi.advanceTimersByTimeAsync(1))
        expect(result.current.isFetchingMore).toBe(true)

        // Wait for loadMore to complete (API delay - 600ms total from start)
        // At 600ms: fetch completes, loading started at 250ms, elapsed = 350ms
        // MIN_LOAD_DURATION = 400ms, so need to wait 50ms more
        await act(() => vi.advanceTimersByTimeAsync(350)) // Total 600ms from start

        // Still loading (needs to complete MIN_LOAD_DURATION of 400ms total)
        expect(result.current.isFetchingMore).toBe(true)

        // Wait 49ms (total 649ms, 49ms after fetch completed)
        await act(() => vi.advanceTimersByTimeAsync(49))
        expect(result.current.isFetchingMore).toBe(true)

        // Wait 1ms more (total 650ms, 50ms after fetch completed, total loading time = 400ms)
        await act(() => vi.advanceTimersByTimeAsync(1))
        expect(result.current.isFetchingMore).toBe(false)

        // Verify both pages have search filter and data accumulates
        expect(result.current.dimensions).toEqual([
            searchDimension1,
            searchDimension2,
        ])
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:test'
        )
        expect(lastInitiateQuery?.params?.page).toBe(2)

        // Reset mockApiDelay for next test
        mockApiDelay = 10
    })

    it('handles filter change followed by search', async () => {
        // Initial dimensions (client-side only, no API fetch since filter doesn't match)
        const fixedDimensions: DimensionMetadataItem[] = [
            {
                id: 'initial-1',
                dimensionId: 'initial-1',
                name: 'Initial Data Element',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'TEXT',
            },
        ]

        const store = createStoreWithPreloadedState({
            filter: 'PROGRAM_INDICATOR', // doesn't match DATA_ELEMENT
        })

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // No API call expected (the filter is not one of the list types)
        expect(mockInitiateCallCount).toBe(0)
        // fixedDimensions filtered out by filter (none match PROGRAM_INDICATOR)
        expect(result.current.dimensions).toEqual([])

        const callCountAfterFilterChange = mockInitiateCallCount

        // Apply search
        act(() => {
            store.dispatch(setSearchTerm('test'))
        })

        // Still no API call (filter still doesn't match)
        expect(mockInitiateCallCount).toBe(callCountAfterFilterChange)
        // Client-side search on empty filtered list
        expect(result.current.dimensions).toEqual([])
    })

    it('handles multiple sequential loadMore calls', async () => {
        // Setup page 1
        const dimension1 = { ...mockApiDimension, id: 'id-1', name: 'Dim 1' }
        mockApiResponse = {
            dimensions: [dimension1],
            pager: { page: 1, pageCount: 3, pageSize: 50, total: 150 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Wait for page 1
        expect(result.current.isLoading).toBe(false)
        expect(result.current.dimensions).toEqual([dimension1])

        expect(allInitiateQueries[0]?.params?.page).toBe(1)

        // Setup page 2
        const dimension2 = { ...mockApiDimension, id: 'id-2', name: 'Dim 2' }
        mockApiResponse = {
            dimensions: [dimension2],
            pager: { page: 2, pageCount: 3, pageSize: 50, total: 150 },
        }

        // Load more (page 2)
        act(() => {
            result.current.loadMore()
        })

        // Wait for loadMore fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([dimension1, dimension2])

        expect(allInitiateQueries[1]?.params?.page).toBe(2)

        // Setup page 3
        const dimension3 = { ...mockApiDimension, id: 'id-3', name: 'Dim 3' }
        mockApiResponse = {
            dimensions: [dimension3],
            pager: { page: 3, pageCount: 3, pageSize: 50, total: 150 },
        }

        // Load more (page 3)
        act(() => {
            result.current.loadMore()
        })

        // Wait for loadMore fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([
            dimension1,
            dimension2,
            dimension3,
        ])

        expect(allInitiateQueries[2]?.params?.page).toBe(3)
        expect(result.current.hasMore).toBe(false)
    })

    it('resets pagination when search changes after loadMore', async () => {
        // Setup initial fetch response (no search)
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Initial fetch is complete
        expect(result.current.isLoading).toBe(false)

        // Setup page 1 for first search
        const firstSearch1 = {
            ...mockApiDimension,
            id: 'first-1',
            name: 'First Search 1',
        }
        mockApiResponse = {
            dimensions: [firstSearch1],
            pager: { page: 1, pageCount: 2, pageSize: 50, total: 100 },
        }

        // Apply first search
        act(() => {
            store.dispatch(setSearchTerm('first'))
        })

        // Wait for search fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([firstSearch1])

        // Setup page 2 of first search with SLOW response
        mockApiDelay = 600 // Slow response to ensure loading state is visible
        const firstSearch2 = {
            ...mockApiDimension,
            id: 'first-2',
            name: 'First Search 2',
        }
        mockApiResponse = {
            dimensions: [firstSearch2],
            pager: { page: 2, pageCount: 2, pageSize: 50, total: 100 },
        }

        // Load more
        act(() => {
            result.current.loadMore()
        })

        // Wait 249ms (just before SHOW_DELAY of 250ms)
        await act(() => vi.advanceTimersByTimeAsync(249))
        expect(result.current.isFetchingMore).toBe(false)

        // Wait 1ms more (total 250ms, SHOW_DELAY expires)
        await act(() => vi.advanceTimersByTimeAsync(1))
        expect(result.current.isFetchingMore).toBe(true)

        // Wait for loadMore to complete (API delay - 600ms total from start)
        // At 600ms: fetch completes, loading started at 250ms, elapsed = 350ms
        // MIN_LOAD_DURATION = 400ms, so need to wait 50ms more
        await act(() => vi.advanceTimersByTimeAsync(350)) // Total 600ms from start

        // Still loading (needs to complete MIN_LOAD_DURATION of 400ms total)
        expect(result.current.isFetchingMore).toBe(true)

        // Wait 49ms (total 649ms, 49ms after fetch completed)
        await act(() => vi.advanceTimersByTimeAsync(49))
        expect(result.current.isFetchingMore).toBe(true)

        // Wait 1ms more (total 650ms, 50ms after fetch completed, total loading time = 400ms)
        await act(() => vi.advanceTimersByTimeAsync(1))
        expect(result.current.isFetchingMore).toBe(false)

        expect(result.current.dimensions).toEqual([firstSearch1, firstSearch2])

        // Setup page 1 for second search
        const secondSearch1 = {
            ...mockApiDimension,
            id: 'second-1',
            name: 'Second Search 1',
        }
        mockApiResponse = {
            dimensions: [secondSearch1],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Change search term - should clear previous data and start from page 1
        act(() => {
            store.dispatch(setSearchTerm('second'))
        })

        // Wait for search fetch
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([secondSearch1])

        // Verify pagination reset and data cleared
        expect(result.current.dimensions).toEqual([secondSearch1])
        expect(lastInitiateQuery?.params?.page).toBe(1)
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:second'
        )

        // Reset mockApiDelay for next test
        mockApiDelay = 10
    })

    it('shows stale data while fetching new search results (stale-while-revalidate)', async () => {
        // Setup fixed dimensions
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({
                id: 'fixed-1',
                name: 'Apple',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: 'fixed-2',
                name: 'Banana',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: 'fixed-3',
                name: 'Apricot',
                dimensionType: 'DATA_ELEMENT',
            }),
        ]

        // Initial API response (empty search)
        const initialFetchedDimension = createDimension({
            id: 'fetched-1',
            name: 'Initial Fetched',
            dimensionType: 'DATA_ELEMENT',
        })
        mockApiResponse = {
            dimensions: [initialFetchedDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Verify initial state: all fixed dimensions + fetched dimension
        expect(result.current.dimensions).toEqual([
            ...fixedDimensions,
            initialFetchedDimension,
        ])

        // Setup search API response (search for "Apple")
        const searchFetchedDimension = createDimension({
            id: 'search-fetched-1',
            name: 'Apple Pie',
            dimensionType: 'DATA_ELEMENT',
        })
        mockApiResponse = {
            dimensions: [searchFetchedDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        // Clear previous call count to track new fetch
        const initialCallCount = mockInitiateCallCount

        // Update search term to "Apple"
        act(() => {
            store.dispatch(setSearchTerm('Apple'))
        })

        // During fetch, dimensions should still show stale data (previous resolvedSearchTerm)
        // Fixed dimensions filtered with empty search term (all), plus previous fetched dimensions
        expect(result.current.dimensions).toEqual([
            ...fixedDimensions,
            initialFetchedDimension,
        ])

        // Wait for search results to update
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        expect(result.current.dimensions).toEqual([
            fixedDimensions[0], // Apple
            searchFetchedDimension,
        ])

        // Verify API was called with search filter
        expect(mockInitiateCallCount).toBe(initialCallCount + 1)
        expect(lastInitiateQuery?.params?.filter).toContain(
            'displayName:ilike:Apple'
        )
    })

    it('immediately filters fixed dimensions when fetch disabled (filter mismatch)', async () => {
        // Setup fixed dimensions
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({
                id: 'fixed-1',
                name: 'Apple',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: 'fixed-2',
                name: 'Banana',
                dimensionType: 'DATA_ELEMENT',
            }),
        ]

        // No API response needed because filter mismatch disables fetch
        mockApiResponse = null

        const store = createStoreWithPreloadedState({
            filter: 'PROGRAM_INDICATOR', // does not match DATA_ELEMENT
        })

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    fixedDimensions,
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // No fetch should occur
        expect(mockInitiateCallCount).toBe(0)
        // Fixed dimensions filtered by filter (none match PROGRAM_INDICATOR)
        expect(result.current.dimensions).toEqual([])

        // Update search term to "Apple"
        act(() => {
            store.dispatch(setSearchTerm('Apple'))
        })

        // Still no fetch (filter still mismatched)
        expect(mockInitiateCallCount).toBe(0)
        // Fixed dimensions should be filtered immediately with new search term
        // Only Apple matches, but filter still PROGRAM_INDICATOR, so none match
        expect(result.current.dimensions).toEqual([])
    })

    it('cleans up loading state on unmount', async () => {
        const removeLoadingStateSpy = vi.spyOn(
            dimensionSelectionActions,
            'removeDimensionListLoadingState'
        )

        // Set up mock response to allow the fetch to complete
        mockApiResponse = {
            dimensions: [mockApiDimension],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 1 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { unmount, result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Fetch is complete
        expect(result.current.isLoading).toBe(false)

        // Unmount hook
        unmount()

        // Verify cleanup action was called
        expect(removeLoadingStateSpy).toHaveBeenCalledWith(
            'event-program-indicators'
        )
    })

    it('isDisabledByFilter recomputes when filter changes', async () => {
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({ id: 'dim-1', dimensionType: 'DATA_ELEMENT' }),
            createDimension({
                id: 'dim-2',
                dimensionType: 'PROGRAM_INDICATOR',
            }),
        ]

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                    fixedDimensions,
                }),
            store
        )

        // Initially enabled (DATA_ELEMENT is a list type)
        expect(result.current.isDisabledByFilter).toBe(false)

        // Change to PROGRAM_INDICATOR (not a list type, but matches fixedDimensions)
        act(() => {
            store.dispatch(setFilter('PROGRAM_INDICATOR'))
        })

        expect(result.current.isDisabledByFilter).toBe(false)

        // Change to CATEGORY (matches neither the list types nor fixedDimensions)
        act(() => {
            store.dispatch(setFilter('CATEGORY'))
        })

        expect(result.current.isDisabledByFilter).toBe(true)
    })

    it('shows the fetched dimensions again when the filter is switched back or cleared', async () => {
        // Setup API response with DATA_ELEMENT dimensions
        const fetchedDataElement1 = createDimension({
            id: 'fetched-de-1',
            name: 'Fetched Data Element 1',
            dimensionType: 'DATA_ELEMENT',
        })
        const fetchedDataElement2 = createDimension({
            id: 'fetched-de-2',
            name: 'Fetched Data Element 2',
            dimensionType: 'DATA_ELEMENT',
        })

        mockApiResponse = {
            dimensions: [fetchedDataElement1, fetchedDataElement2],
            pager: { page: 1, pageCount: 1, pageSize: 50, total: 2 },
        }

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        expect(result.current.dimensions).toEqual([
            fetchedDataElement1,
            fetchedDataElement2,
        ])

        // Change filter to PROGRAM_INDICATOR
        act(() => {
            store.dispatch(setFilter('PROGRAM_INDICATOR'))
        })

        // DATA_ELEMENT dimensions should be filtered out
        expect(result.current.dimensions).toEqual([])

        // Change filter back to DATA_ELEMENT
        act(() => {
            store.dispatch(setFilter('DATA_ELEMENT'))
        })

        expect(result.current.dimensions).toEqual([
            fetchedDataElement1,
            fetchedDataElement2,
        ])

        // Clear filter
        act(() => {
            store.dispatch(clearFilter())
        })

        // All dimensions should be shown with no filter
        expect(result.current.dimensions).toEqual([
            fetchedDataElement1,
            fetchedDataElement2,
        ])
    })

    it('works without dimensionListKey (for cards without async data)', async () => {
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({
                id: 'fixed-1',
                name: 'Fixed Dimension 1',
                dimensionType: 'ORGANISATION_UNIT',
            }),
            createDimension({
                id: 'fixed-2',
                name: 'Fixed Dimension 2',
                dimensionType: 'PERIOD',
            }),
        ]

        const store = createStoreWithPreloadedState()

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    // No dimensionListKey provided
                    fixedDimensions,
                }),
            store
        )

        // Should return fixed dimensions without any API calls
        expect(result.current.dimensions).toEqual(fixedDimensions)
        expect(result.current.isLoading).toBe(false)
        expect(result.current.error).toBeUndefined()
        expect(result.current.hasMore).toBe(false)
        expect(mockInitiateCallCount).toBe(0)
    })

    it('does not fetch when dimensionListKey is undefined even with baseQuery', async () => {
        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    // No dimensionListKey provided
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Should not fetch even though the filter is a list type
        expect(result.current.dimensions).toEqual([])
        expect(result.current.isLoading).toBe(false)
        expect(mockInitiateCallCount).toBe(0)
    })

    it('filters fixed dimensions when dimensionListKey is undefined', async () => {
        const fixedDimensions: DimensionMetadataItem[] = [
            createDimension({
                id: 'fixed-1',
                name: 'Fixed Dimension 1',
                dimensionType: 'ORGANISATION_UNIT',
            }),
            createDimension({
                id: 'fixed-2',
                name: 'Fixed Dimension 2',
                dimensionType: 'PERIOD',
            }),
            createDimension({
                id: 'fixed-3',
                name: 'Another Fixed Dimension',
                dimensionType: 'ORGANISATION_UNIT',
            }),
        ]

        const store = createStoreWithPreloadedState()

        const { result } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    // No dimensionListKey provided
                    fixedDimensions,
                }),
            store
        )

        // Initially all fixed dimensions should be shown
        expect(result.current.dimensions).toEqual(fixedDimensions)

        // Apply ORGANISATION_UNIT filter
        act(() => {
            store.dispatch(setFilter('ORGANISATION_UNIT'))
        })

        // Only ORGANISATION_UNIT dimensions should be shown
        expect(result.current.dimensions).toEqual([
            createDimension({
                id: 'fixed-1',
                name: 'Fixed Dimension 1',
                dimensionType: 'ORGANISATION_UNIT',
            }),
            createDimension({
                id: 'fixed-3',
                name: 'Another Fixed Dimension',
                dimensionType: 'ORGANISATION_UNIT',
            }),
        ])

        // Apply search term
        act(() => {
            store.dispatch(setSearchTerm('Another'))
        })

        // Only matching dimension should be shown
        expect(result.current.dimensions).toEqual([
            createDimension({
                id: 'fixed-3',
                name: 'Another Fixed Dimension',
                dimensionType: 'ORGANISATION_UNIT',
            }),
        ])
    })

    it('handles API errors and sets error state', async () => {
        const apiError = new Error('API Error: Failed to fetch dimensions')
        mockApiError = apiError

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        expect(result.current.error).toBeDefined()
        expect(result.current.error?.message).toContain('API Error')
        expect(result.current.isLoading).toBe(false)
        expect(result.current.dimensions).toEqual([])
    })

    describe('hasNoData', () => {
        const fetchEmptyList = async ({
            dimensionTypes = DATA_ELEMENT_TYPES,
            fixedDimensions,
            ...storeOverrides
        }: {
            dimensionTypes?: readonly DimensionType[]
            fixedDimensions?: DimensionMetadataItem[]
            searchTerm?: string
            filter?: DimensionType
        } = {}) => {
            mockApiResponse = {
                dimensions: [],
                pager: { page: 1, pageCount: 1, pageSize: 50, total: 0 },
            }
            const { result } = await renderHookAndWaitForInitialLoad(
                () =>
                    useDimensionList({
                        dimensionListKey: 'event-program-indicators',
                        baseQuery,
                        dimensionTypes,
                        fixedDimensions,
                    }),
                createStoreWithPreloadedState(storeOverrides)
            )
            return result.current
        }

        it('is true when an empty list was fetched without search or filter', async () => {
            expect((await fetchEmptyList()).hasNoData).toBe(true)
        })

        it('is true when the filter is the only type of the list', async () => {
            expect(
                (await fetchEmptyList({ filter: 'DATA_ELEMENT' })).hasNoData
            ).toBe(true)
        })

        it('is false when the filter leaves out some types of the list', async () => {
            const result = await fetchEmptyList({
                dimensionTypes: STAGE_DIMENSION_TYPES,
                filter: 'DATA_ELEMENT',
            })
            expect(result.hasNoData).toBe(false)
        })

        it('is false when an empty list was fetched with a search', async () => {
            expect(
                (await fetchEmptyList({ searchTerm: 'malaria' })).hasNoData
            ).toBe(false)
        })

        it('is false when the list has fixed dimensions', async () => {
            const result = await fetchEmptyList({
                fixedDimensions: [
                    createDimension({
                        id: 'fixed-1',
                        name: 'Fixed Dimension',
                        dimensionType: 'DATA_ELEMENT',
                    }),
                ],
            })
            expect(result.hasNoData).toBe(false)
        })
    })

    it('handles unmount during active fetch', async () => {
        // Set a longer API delay to ensure fetch is still in progress
        mockApiDelay = 1000

        const store = createStoreWithPreloadedState({ filter: 'DATA_ELEMENT' })

        const { unmount } = renderHookWithReduxStoreProvider(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    dimensionTypes: DATA_ELEMENT_TYPES,
                }),
            store
        )

        // Unmount immediately while fetch is in progress
        unmount()

        // Advance timers past the API delay
        await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        // No assertions needed - just verifying no errors occur
        // The hook should handle unmount gracefully in performFetch

        // Reset mockApiDelay for other tests
        mockApiDelay = 10
    })

    it('accepts custom transformer', async () => {
        const customTransformer: Transformer = vi.fn((data) => {
            // Simulate a different response structure (non-paginated example)
            const response = data as {
                trackedEntityTypeAttributes: Array<{
                    trackedEntityAttribute: {
                        id: string
                        name: string
                        valueType: string
                    }
                }>
            }
            const dimensions = response.trackedEntityTypeAttributes.map(
                (item) => ({
                    id: item.trackedEntityAttribute.id,
                    dimensionId: item.trackedEntityAttribute.id,
                    name: item.trackedEntityAttribute.name,
                    dimensionType: 'DATA_ELEMENT' as const,
                    valueType: item.trackedEntityAttribute.valueType as 'TEXT',
                    dimensionItemType: 'DATA_ELEMENT' as const,
                })
            )
            // No pager in this response, so nextPage is null
            return { dimensions, nextPage: null }
        })

        mockApiResponse = {
            trackedEntityTypeAttributes: [
                {
                    trackedEntityAttribute: {
                        id: 'attr-1',
                        name: 'Attribute 1',
                        valueType: 'TEXT',
                    },
                },
                {
                    trackedEntityAttribute: {
                        id: 'attr-2',
                        name: 'Attribute 2',
                        valueType: 'NUMBER',
                    },
                },
            ],
        }

        const store = createStoreWithPreloadedState()

        const { result } = await renderHookAndWaitForInitialLoad(
            () =>
                useDimensionList({
                    dimensionListKey: 'event-program-indicators',
                    baseQuery,
                    transformer: customTransformer,
                }),
            store
        )

        expect(customTransformer).toHaveBeenCalledWith(mockApiResponse)
        expect(result.current.dimensions).toHaveLength(2)
        expect(result.current.dimensions[0].id).toBe('attr-1')
        expect(result.current.dimensions[0].name).toBe('Attribute 1')
        expect(result.current.hasMore).toBe(false) // No pager in response
    })

    describe('a list fetched once', () => {
        const fetchedOnceQuery: DimensionListBaseQuery = {
            resource: 'trackedEntityTypes',
            id: 'tet1',
            params: { paging: false },
        }
        const ATTRIBUTE_TYPES: DimensionType[] = ['PROGRAM_ATTRIBUTE']
        const attributes = Array.from({ length: 25 }, (_, index) => {
            const number = String(index + 1).padStart(2, '0')
            return createDimension({
                id: `tet1.attr-${number}`,
                dimensionId: `attr-${number}`,
                name: `Attribute ${number}`,
                dimensionType: 'PROGRAM_ATTRIBUTE',
            })
        })
        const registrationOrgUnit = createDimension({
            id: 'tet1.ou',
            dimensionId: 'ou',
            name: 'Registration org. unit',
            dimensionType: 'ORGANISATION_UNIT',
        })
        const renderFetchedOnceList = ({
            store = createStoreWithPreloadedState(),
            fetchedDimensions = attributes,
            fixedDimensions,
        }: {
            store?: ReturnType<typeof setupStore>
            fetchedDimensions?: DimensionMetadataItem[]
            fixedDimensions?: DimensionMetadataItem[]
        } = {}) =>
            renderHookWithReduxStoreProvider(
                () =>
                    useDimensionList({
                        dimensionListKey: 'tracked-entity-type',
                        baseQuery: fetchedOnceQuery,
                        dimensionTypes: ATTRIBUTE_TYPES,
                        fixedDimensions,
                        transformer: () => ({
                            dimensions: fetchedDimensions,
                            nextPage: null,
                        }),
                    }),
                store
            )
        const waitForFetch = () =>
            act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

        it('fetches once on mount, without filter or page params', async () => {
            const store = createStoreWithPreloadedState({ searchTerm: 'attr' })
            renderFetchedOnceList({ store })
            await waitForFetch()

            expect(mockInitiateCallCount).toBe(1)
            expect(lastInitiateQuery).toEqual(fetchedOnceQuery)
        })

        it('does not fetch again on a search, a filter or loadMore', async () => {
            const store = createStoreWithPreloadedState()
            const { result } = renderFetchedOnceList({ store })
            await waitForFetch()

            act(() => {
                store.dispatch(setSearchTerm('attribute'))
            })
            await waitForFetch()
            act(() => {
                store.dispatch(setFilter('PROGRAM_ATTRIBUTE'))
            })
            await waitForFetch()
            act(() => {
                result.current.loadMore()
            })
            await waitForFetch()

            expect(mockInitiateCallCount).toBe(1)
        })

        it('searches the fetched items on the client', async () => {
            const store = createStoreWithPreloadedState()
            const { result } = renderFetchedOnceList({ store })
            await waitForFetch()

            act(() => {
                store.dispatch(setSearchTerm('attribute 2'))
            })

            expect(result.current.dimensions.map(({ name }) => name)).toEqual([
                'Attribute 20',
                'Attribute 21',
                'Attribute 22',
                'Attribute 23',
                'Attribute 24',
                'Attribute 25',
            ])
            expect(result.current.resolvedSearchTerm).toBe('attribute 2')
            expect(result.current.hasMore).toBe(false)
        })

        it('shows 10 more on loadMore without a loading state', async () => {
            const { result } = renderFetchedOnceList()
            await waitForFetch()

            expect(result.current.dimensions).toEqual(attributes.slice(0, 10))
            expect(result.current.hasMore).toBe(true)

            act(() => {
                result.current.loadMore()
            })

            expect(result.current.dimensions).toEqual(attributes.slice(0, 20))
            await act(() => vi.advanceTimersByTimeAsync(500))
            expect(result.current.isFetchingMore).toBe(false)
        })

        it('shows every item after the last loadMore and has no more', async () => {
            const { result } = renderFetchedOnceList()
            await waitForFetch()

            act(() => result.current.loadMore())
            act(() => result.current.loadMore())

            expect(result.current.dimensions).toEqual(attributes)
            expect(result.current.hasMore).toBe(false)
        })

        it('has no more when nothing was fetched', async () => {
            const { result } = renderFetchedOnceList({ fetchedDimensions: [] })
            await waitForFetch()

            expect(result.current.hasMore).toBe(false)
        })

        it('fetches on mount when the filter leaves the list out, and shows the items once it is cleared', async () => {
            const store = createStoreWithPreloadedState({
                filter: 'DATA_ELEMENT',
            })
            const { result } = renderFetchedOnceList({ store })
            await waitForFetch()

            expect(mockInitiateCallCount).toBe(1)
            expect(result.current.isDisabledByFilter).toBe(true)
            expect(result.current.dimensions).toEqual([])

            act(() => {
                store.dispatch(clearFilter())
            })

            expect(result.current.dimensions).toEqual(attributes.slice(0, 10))
            expect(mockInitiateCallCount).toBe(1)
        })

        it('filters by the search made while the fetch was in flight', async () => {
            const store = createStoreWithPreloadedState()
            const { result } = renderFetchedOnceList({ store })

            act(() => {
                store.dispatch(setSearchTerm('attribute 2'))
            })
            await waitForFetch()

            expect(mockInitiateCallCount).toBe(1)
            expect(result.current.dimensions).toHaveLength(6)
        })

        it('puts the fixed items in front', async () => {
            const store = createStoreWithPreloadedState()
            const { result } = renderFetchedOnceList({
                store,
                fixedDimensions: [registrationOrgUnit],
            })
            await waitForFetch()

            expect(result.current.dimensions).toEqual([
                registrationOrgUnit,
                ...attributes.slice(0, 10),
            ])

            act(() => {
                store.dispatch(setSearchTerm('registration'))
            })

            expect(result.current.dimensions).toEqual([registrationOrgUnit])
        })

        it('reports hasNoData when nothing was fetched and there are no fixed items', async () => {
            const { result } = renderFetchedOnceList({ fetchedDimensions: [] })
            await waitForFetch()

            expect(result.current.hasNoData).toBe(true)
        })

        it('reports hasNoData when nothing was fetched during a search', async () => {
            const { result } = renderFetchedOnceList({
                store: createStoreWithPreloadedState({ searchTerm: 'name' }),
                fetchedDimensions: [],
            })
            await waitForFetch()

            expect(result.current.hasNoData).toBe(true)
        })

        it('fetches again on the next search after a failed fetch', async () => {
            mockApiError = new Error('API Error: Failed to fetch attributes')
            const store = createStoreWithPreloadedState()
            const { result } = renderFetchedOnceList({ store })
            await waitForFetch()

            mockApiError = null
            act(() => {
                store.dispatch(setSearchTerm('attribute 2'))
            })
            await waitForFetch()

            expect(mockInitiateCallCount).toBe(2)
            expect(lastInitiateQuery).toEqual(fetchedOnceQuery)
            expect(result.current.error).toBeUndefined()
            expect(result.current.dimensions).toHaveLength(6)
        })

        it('does not fetch again after a failed fetch until the search changes', async () => {
            mockApiError = new Error('API Error: Failed to fetch attributes')
            renderFetchedOnceList()
            await waitForFetch()
            await waitForFetch()

            expect(mockInitiateCallCount).toBe(1)
        })

        it('reports the fetch error', async () => {
            mockApiError = new Error('API Error: Failed to fetch attributes')
            const { result } = renderFetchedOnceList()
            await waitForFetch()

            expect(result.current.error?.message).toContain('API Error')
            expect(result.current.dimensions).toEqual([])
        })
    })

    describe('a query for several dimension types', () => {
        const multiTypeQuery: DimensionListBaseQuery = {
            resource: 'analytics/events/query/dimensions',
            params: { paging: true },
        }
        const allTypesFilter =
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]'
        const category = createDimension({
            id: 'stage-1.cat-1',
            name: 'Implementing Partner',
            dimensionType: 'CATEGORY',
        })
        const renderMultiTypeList = (store: ReturnType<typeof setupStore>) =>
            renderHookAndWaitForInitialLoad(
                () =>
                    useDimensionList({
                        dimensionListKey: 'event-program-indicators',
                        baseQuery: multiTypeQuery,
                        dimensionTypes: STAGE_DIMENSION_TYPES,
                    }),
                store
            )

        it('asks only for the filtered type', async () => {
            mockApiResponse = {
                dimensions: [category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 1 },
            }
            const store = createStoreWithPreloadedState({ filter: 'CATEGORY' })

            const { result } = await renderMultiTypeList(store)

            expect(lastInitiateQuery?.params?.filter).toEqual([
                'dimensionType:eq:CATEGORY',
            ])
            expect(result.current.dimensions).toEqual([category])
        })

        it('fetches the first page again when the filter picks or clears one of the types', async () => {
            mockApiResponse = {
                dimensions: [mockApiDimension, category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 2 },
            }
            const store = createStoreWithPreloadedState()

            const { result } = await renderMultiTypeList(store)

            mockApiResponse = {
                dimensions: [category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 1 },
            }
            act(() => {
                store.dispatch(setFilter('CATEGORY'))
            })
            await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

            expect(lastInitiateQuery?.params?.filter).toEqual([
                'dimensionType:eq:CATEGORY',
            ])
            expect(lastInitiateQuery?.params?.page).toBe(1)
            expect(result.current.dimensions).toEqual([category])

            mockApiResponse = {
                dimensions: [mockApiDimension, category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 2 },
            }
            act(() => {
                store.dispatch(clearFilter())
            })
            await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

            expect(lastInitiateQuery?.params?.filter).toEqual([
                allTypesFilter,
                allTypesFilter,
            ])
            expect(result.current.dimensions).toEqual([
                mockApiDimension,
                category,
            ])
        })

        it('keeps showing the list of the previous filter until the new page arrives', async () => {
            const fixedDataElement = createDimension({
                id: 'fixed-de',
                name: 'Fixed data element',
                dimensionType: 'DATA_ELEMENT',
            })
            const fixedCategory = createDimension({
                id: 'fixed-cat',
                name: 'Fixed category',
                dimensionType: 'CATEGORY',
            })
            mockApiResponse = {
                dimensions: [mockApiDimension, category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 2 },
            }
            const store = createStoreWithPreloadedState()
            const { result } = await renderHookAndWaitForInitialLoad(
                () =>
                    useDimensionList({
                        dimensionListKey: 'event-program-indicators',
                        baseQuery: multiTypeQuery,
                        dimensionTypes: STAGE_DIMENSION_TYPES,
                        fixedDimensions: [fixedDataElement, fixedCategory],
                    }),
                store
            )
            const previousList = [
                fixedDataElement,
                fixedCategory,
                mockApiDimension,
                category,
            ]
            expect(result.current.dimensions).toEqual(previousList)

            mockApiResponse = {
                dimensions: [category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 1 },
            }
            act(() => {
                store.dispatch(setFilter('CATEGORY'))
            })

            expect(result.current.dimensions).toEqual(previousList)

            await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

            expect(result.current.dimensions).toEqual([fixedCategory, category])
        })

        it('does not fetch when the filter is not one of the types', async () => {
            const store = createStoreWithPreloadedState()
            await renderMultiTypeList(store)
            const callCount = mockInitiateCallCount

            act(() => {
                store.dispatch(setFilter('PROGRAM_INDICATOR'))
            })
            await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

            expect(mockInitiateCallCount).toBe(callCount)
        })

        it('fetches for a filter picked during a fetch once that fetch is done', async () => {
            mockApiResponse = {
                dimensions: [category],
                pager: { page: 1, pageCount: 1, pageSize: 10, total: 1 },
            }
            const store = createStoreWithPreloadedState()
            const { result } = renderHookWithReduxStoreProvider(
                () =>
                    useDimensionList({
                        dimensionListKey: 'event-program-indicators',
                        baseQuery: multiTypeQuery,
                        dimensionTypes: STAGE_DIMENSION_TYPES,
                    }),
                store
            )

            act(() => {
                store.dispatch(setFilter('CATEGORY'))
            })
            expect(mockInitiateCallCount).toBe(1)

            await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))
            await act(() => vi.advanceTimersByTimeAsync(mockApiDelay))

            expect(
                allInitiateQueries.map((query) => query.params?.filter)
            ).toEqual([
                [allTypesFilter, allTypesFilter],
                ['dimensionType:eq:CATEGORY'],
            ])
            expect(result.current.dimensions).toEqual([category])
        })
    })
})

import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import {
    useAppSelector,
    useCrossTetMismatch,
    useDimensionLayoutBlockedMessage,
} from '@hooks'
import {
    initialState as dimensionSelectionInitialState,
    dimensionSelectionSlice,
    isDimensionCardCollapsed,
    setSearchTerm,
    toggleDimensionCardIsCollapsed,
} from '@store/dimensions-selection-slice'
import {
    initialState as visUiConfigInitialState,
    visUiConfigSlice,
} from '@store/vis-ui-config-slice'
import { renderHookWithAppWrapper } from '@test-utils/app-wrapper'
import { act } from '@testing-library/react'
import type {
    DimensionCardKey,
    DimensionMetadataItem,
    InitialMetadataItems,
    RootState,
} from '@types'
import deepmerge from 'deepmerge'
import { describe, expect, it } from 'vitest'
import {
    combineSearchResults,
    useIsCardCrossTetBlocked,
    useSearchResults,
    useSyncAutoCollapse,
    type SearchResults,
} from '../sidebar-disabling'

const trackerProgramMetadata = {
    progA: {
        id: 'progA',
        name: 'Tracker A',
        programType: 'WITH_REGISTRATION',
        trackedEntityType: { id: 'tetA', name: 'Person' },
    },
}

const eventProgramMetadata = {
    evtA: {
        id: 'evtA',
        name: 'Event A',
        programType: 'WITHOUT_REGISTRATION',
    },
}

const differentTetDimMetadata: InitialMetadataItems = {
    tetB: { id: 'tetB', name: 'Household' },
    'tetB.ou': {
        id: 'tetB.ou',
        dimensionId: 'ou',
        name: 'Registration org. unit',
        dimensionType: 'ORGANISATION_UNIT',
        trackedEntityTypeId: 'tetB',
    },
}

/* A program-scope dim resolving to the data source's own TET (tetA), used to
 * exercise the "TETs match" path. */
const sameTetDimMetadata: InitialMetadataItems = {
    'progA.de1': {
        id: 'progA.de1',
        dimensionId: 'de1',
        name: 'Data element 1',
        dimensionType: 'DATA_ELEMENT',
        programId: 'progA',
    },
}

const layoutWith = (dimensionId: string) => ({
    columns: [dimensionId],
    rows: [],
    filters: [],
})

const initialPreloadedState: Partial<RootState> = {
    dimensionSelection: dimensionSelectionInitialState,
    visUiConfig: visUiConfigInitialState,
}

const buildOptions = ({
    state,
    metadata,
}: {
    state?: Partial<RootState>
    metadata?: InitialMetadataItems
} = {}) => ({
    metadata,
    partialStore: {
        reducer: {
            dimensionSelection: dimensionSelectionSlice.reducer,
            visUiConfig: visUiConfigSlice.reducer,
        },
        preloadedState: deepmerge(initialPreloadedState, state ?? {}),
    },
})

const makeDim = (
    overrides: Partial<DimensionMetadataItem>
): DimensionMetadataItem =>
    ({
        id: overrides.id ?? 'fallback.id',
        dimensionId: overrides.dimensionId ?? 'fallback',
        name: overrides.name ?? 'Fallback',
        dimensionType: overrides.dimensionType ?? 'DATA_ELEMENT',
        ...overrides,
    }) as DimensionMetadataItem

describe('useCrossTetMismatch', () => {
    it('returns the TET names when the data source TET differs from the layout TET', async () => {
        const { result } = await renderHookWithAppWrapper(
            () => useCrossTetMismatch(),
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...differentTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('tetB.ou'),
                    },
                },
            })
        )
        expect(result.current).toEqual({
            dataSourceTetName: 'Person',
            layoutTetName: 'Household',
            layoutTetId: 'tetB',
        })
    })

    it('returns null when the data source TET matches the layout TET', async () => {
        const { result } = await renderHookWithAppWrapper(
            () => useCrossTetMismatch(),
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...sameTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('progA.de1'),
                    },
                },
            })
        )
        expect(result.current).toBeNull()
    })

    it('returns null for an event-program data source (no TET)', async () => {
        const { result } = await renderHookWithAppWrapper(
            () => useCrossTetMismatch(),
            buildOptions({
                metadata: {
                    ...eventProgramMetadata,
                    ...differentTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'evtA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('tetB.ou'),
                    },
                },
            })
        )
        expect(result.current).toBeNull()
    })
})

describe('useIsCardCrossTetBlocked', () => {
    it('blocks every program-scoped card on TET mismatch, but not generic cards', async () => {
        const { result } = await renderHookWithAppWrapper(
            () => ({
                tet: useIsCardCrossTetBlocked('program-tracked-entity-type'),
                enrollment: useIsCardCrossTetBlocked('enrollment'),
                event: useIsCardCrossTetBlocked('event-with-registration'),
                pi: useIsCardCrossTetBlocked('enrollment-program-indicators'),
                metadata: useIsCardCrossTetBlocked('metadata'),
                other: useIsCardCrossTetBlocked('other'),
            }),
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...differentTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('tetB.ou'),
                    },
                },
            })
        )
        expect(result.current).toEqual({
            tet: true,
            enrollment: true,
            event: true,
            pi: true,
            metadata: false,
            other: false,
        })
    })

    it('blocks only the tracked-entity-type card for a TET data source', async () => {
        const { result } = await renderHookWithAppWrapper(
            () => useIsCardCrossTetBlocked('tracked-entity-type'),
            buildOptions({
                metadata: {
                    tetA: { id: 'tetA', name: 'Person' },
                    ...differentTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'tetA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('tetB.ou'),
                    },
                },
            })
        )
        expect(result.current).toBe(true)
    })

    it('returns false when the TETs match', async () => {
        const { result } = await renderHookWithAppWrapper(
            () => useIsCardCrossTetBlocked('enrollment'),
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...sameTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('progA.de1'),
                    },
                },
            })
        )
        expect(result.current).toBe(false)
    })
})

describe('useSyncAutoCollapse', () => {
    const renderSync = (
        cardKey: DimensionCardKey,
        options: unknown,
        getSearchResults: () => SearchResults | undefined = () => undefined
    ) =>
        renderHookWithAppWrapper(
            () => {
                useSyncAutoCollapse(cardKey, getSearchResults())
                return useAppSelector((state) =>
                    isDimensionCardCollapsed(state, cardKey)
                )
            },
            options as Parameters<typeof renderHookWithAppWrapper>[1]
        )

    it('collapses an affected card on TET mismatch', async () => {
        const { result } = await renderSync(
            'enrollment',
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...differentTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                        dimensionCardCollapsedStates: { enrollment: false },
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('tetB.ou'),
                    },
                },
            })
        )
        expect(result.current).toBe(true)
    })

    it('re-expands a collapsed card once it has no reason to stay collapsed', async () => {
        const { result } = await renderSync(
            'enrollment',
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...sameTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                        dimensionCardCollapsedStates: { enrollment: true },
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: layoutWith('progA.de1'),
                    },
                },
            })
        )
        expect(result.current).toBe(false)
    })

    it('collapses a program-indicators card outside line list', async () => {
        const { result } = await renderSync(
            'enrollment-program-indicators',
            buildOptions({
                metadata: trackerProgramMetadata,
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                        dimensionCardCollapsedStates: {
                            'enrollment-program-indicators': false,
                        },
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        visualizationType: 'PIVOT_TABLE',
                    },
                },
            })
        )
        expect(result.current).toBe(true)
    })

    it('leaves a program-indicators card expanded in line list', async () => {
        const { result } = await renderSync(
            'enrollment-program-indicators',
            buildOptions({
                metadata: trackerProgramMetadata,
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                        dimensionCardCollapsedStates: {
                            'enrollment-program-indicators': false,
                        },
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        visualizationType: 'LINE_LIST',
                    },
                },
            })
        )
        expect(result.current).toBe(false)
    })

    describe('a program-indicators card in a pivot table during a search', () => {
        const PI_CARD = 'enrollment-program-indicators'

        const renderPiCardInPivotTable = (
            search: Pick<
                typeof dimensionSelectionInitialState,
                'searchTerm' | 'filter'
            >,
            getSearchResults: () => SearchResults | undefined
        ) =>
            renderSync(
                PI_CARD,
                buildOptions({
                    metadata: trackerProgramMetadata,
                    state: {
                        dimensionSelection: {
                            ...dimensionSelectionInitialState,
                            dataSourceId: 'progA',
                            ...search,
                            dimensionCardCollapsedStates: { [PI_CARD]: false },
                        },
                        visUiConfig: {
                            ...visUiConfigInitialState,
                            visualizationType: 'PIVOT_TABLE',
                        },
                    },
                }),
                getSearchResults
            )

        it('stays open while the search has results in it', async () => {
            const { result } = await renderPiCardInPivotTable(
                { searchTerm: 'wei', filter: null },
                () => 'found'
            )
            expect(result.current).toBe(false)
        })

        it('collapses when the search has no results in it', async () => {
            const { result } = await renderPiCardInPivotTable(
                { searchTerm: 'wei', filter: null },
                () => 'notFound'
            )
            expect(result.current).toBe(true)
        })

        it('keeps its state while it waits for the results', async () => {
            const { result } = await renderPiCardInPivotTable(
                { searchTerm: 'wei', filter: null },
                () => 'pending'
            )
            expect(result.current).toBe(false)
        })

        it('collapses again once the search is cleared', async () => {
            const { result, store } = await renderPiCardInPivotTable(
                { searchTerm: 'wei', filter: null },
                () => 'found'
            )
            act(() => {
                store.dispatch(setSearchTerm(''))
            })
            expect(result.current).toBe(true)
        })

        it('collapses when a filter has no results in it', async () => {
            const { result } = await renderPiCardInPivotTable(
                { searchTerm: '', filter: 'DATA_ELEMENT' },
                () => 'notFound'
            )
            expect(result.current).toBe(true)
        })

        it('leaves a card the user opened open when a new search keeps it collapsible', async () => {
            const { result, store } = await renderPiCardInPivotTable(
                { searchTerm: '', filter: null },
                () => 'notFound'
            )
            act(() => {
                store.dispatch(toggleDimensionCardIsCollapsed(PI_CARD))
            })
            act(() => {
                store.dispatch(setSearchTerm('wei'))
            })
            expect(result.current).toBe(false)
        })
    })
})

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
            buildOptions({
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        searchTerm,
                    },
                },
            }) as Parameters<typeof renderHookWithAppWrapper>[1]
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
            dimensions: [makeDim({})],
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

describe('useDimensionLayoutBlockedMessage', () => {
    it('returns null when no rule applies', async () => {
        const dim = makeDim({ id: 'stage1.de1', dimensionId: 'de1' })
        const { result } = await renderHookWithAppWrapper(
            () => useDimensionLayoutBlockedMessage(dim),
            buildOptions({
                state: {
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        visualizationType: 'LINE_LIST',
                    },
                },
            })
        )
        expect(result.current).toBeNull()
    })

    it('returns the cross-TET message when the dim TET differs from the layout TET', async () => {
        const dim = makeDim({
            id: 'progA.de1',
            dimensionId: 'de1',
            programId: 'progA',
        })
        const { result } = await renderHookWithAppWrapper(
            () => useDimensionLayoutBlockedMessage(dim),
            buildOptions({
                metadata: {
                    ...trackerProgramMetadata,
                    ...differentTetDimMetadata,
                },
                state: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        visualizationType: 'LINE_LIST',
                        layout: layoutWith('tetB.ou'),
                    },
                },
            })
        )
        expect(result.current).toMatch(/cannot be combined with/)
    })
})

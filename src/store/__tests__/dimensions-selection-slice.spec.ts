import type { EngineError } from '@api/parse-engine-error'
import type { DimensionCardKey, DimensionListKey } from '@types'
import { describe, it, expect } from 'vitest'
import {
    dimensionSelectionSlice,
    initialState,
    initialListLoadingState,
    type DimensionSelectionState,
    clearDataSourceId,
    setDataSourceId,
    clearSearchTerm,
    setSearchTerm,
    clearFilter,
    setFilter,
    toggleAllDimensionCardsIsCollapsed,
    clearDimensionCardCollapsedStates,
    clearDimensionListLoadingStates,
    removeDimensionCardCollapsedState,
    removeDimensionListLoadingState,
    addDimensionCardCollapsedState,
    addDimensionListLoadingState,
    toggleDimensionCardIsCollapsed,
    setDimensionListLoadStart,
    setDimensionListLoadError,
    setDimensionListLoadSuccess,
    clearMultiSelection,
    addItemToMultiSelection,
    removeItemFromMultiSelection,
    toggleItemInMultiSelection,
    toggleDimensionSubsectionIsCollapsed,
    removeDimensionSubsectionCollapsedState,
    expandDimensionCardForSearchMatch,
    setDimensionListResults,
    removeDimensionListResults,
    getDimensionCardSearchResults,
    getSearchTerm,
    getDataSourceId,
    isSelectedDataSourceId,
    getFilter,
    areAllDimensionCardsCollapsed,
    isAnyDimensionListLoading,
    getAllDimensionListLoadErrors,
    isDimensionCardCollapsed,
    isDimensionSubsectionCollapsed,
    isDimensionListLoading,
    getDimensionListError,
    getMultiSelectedDimensionIds,
    isMultiSelecting,
    isDimensionMultiSelected,
} from '../dimensions-selection-slice'

type RootState = {
    dimensionSelection: DimensionSelectionState
}

const createRootState = (
    dimensionSelectionState: Partial<DimensionSelectionState>
): RootState => ({
    dimensionSelection: {
        ...initialState,
        ...dimensionSelectionState,
    },
})

describe('dimensionSelectionSlice', () => {
    const reducer = dimensionSelectionSlice.reducer

    it('should return the initial state', () => {
        expect(reducer(undefined, { type: 'unknown' })).toEqual(initialState)
    })

    describe('reducers', () => {
        it('should clear data source ID', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                dataSourceId: 'test',
            }

            const state = reducer(prevstate, clearDataSourceId())
            expect(state.dataSourceId).toBe(null)
        })

        it('should set data source', () => {
            const state = reducer(initialState, setDataSourceId('test'))
            expect(state.dataSourceId).toEqual('test')
        })

        it('forgets the list results of the previous data source', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dataSourceId: 'programA',
                dimensionListResults: {
                    'enrollment-program-indicators': {
                        'enrollment-program-indicators': {
                            searchTerm: 'wei',
                            filter: null,
                            hasResults: true,
                        },
                    },
                },
            }

            const state = reducer(prevState, setDataSourceId('programB'))
            expect(state.dimensionListResults).toEqual({})
        })

        it('keeps the list results when the same data source is set again', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dataSourceId: 'programA',
                dimensionListResults: {
                    'enrollment-program-indicators': {
                        'enrollment-program-indicators': {
                            searchTerm: 'wei',
                            filter: null,
                            hasResults: true,
                        },
                    },
                },
            }

            const state = reducer(prevState, setDataSourceId('programA'))
            expect(state.dimensionListResults).toEqual(
                prevState.dimensionListResults
            )
        })

        it('should clear search term', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                searchTerm: 'test',
            }

            const state = reducer(prevstate, clearSearchTerm())
            expect(state.searchTerm).toBe('')
        })

        it('should set search term', () => {
            const state = reducer(initialState, setSearchTerm('new term'))
            expect(state.searchTerm).toBe('new term')
        })

        it('should clear filter', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                filter: 'ORGANISATION_UNIT',
            }
            const state = reducer(prevstate, clearFilter())
            expect(state.filter).toBe(null)
        })

        it('should set filter', () => {
            const state = reducer(initialState, setFilter('PERIOD'))
            expect(state.filter).toBe('PERIOD')
        })

        it('should toggle all collapsed when groups exist', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionCardCollapsedStates: {
                    metadata: false,
                    other: false,
                },
            }

            // First toggle: should collapse all
            let state = reducer(prevState, toggleAllDimensionCardsIsCollapsed())
            expect(state.dimensionCardCollapsedStates.metadata).toBe(true)
            expect(state.dimensionCardCollapsedStates.other).toBe(true)

            // Second toggle: should expand all
            state = reducer(state, toggleAllDimensionCardsIsCollapsed())
            expect(state.dimensionCardCollapsedStates.metadata).toBe(false)
            expect(state.dimensionCardCollapsedStates.other).toBe(false)
        })

        it('should handle toggle all collapsed when some groups are collapsed', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionCardCollapsedStates: {
                    metadata: true,
                    other: false,
                },
            }

            // Not all collapsed, so should collapse all
            const state = reducer(
                prevState,
                toggleAllDimensionCardsIsCollapsed()
            )
            expect(state.dimensionCardCollapsedStates.metadata).toBe(true)
            expect(state.dimensionCardCollapsedStates.other).toBe(true)
        })

        it('should do nothing when toggling all collapsed with no groups', () => {
            const state = reducer(
                initialState,
                toggleAllDimensionCardsIsCollapsed()
            )
            expect(state.dimensionCardCollapsedStates).toEqual({})
        })

        it('should clear dimension card collapse states', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionCardCollapsedStates: {
                    metadata: true,
                },
            }
            const state = reducer(
                prevState,
                clearDimensionCardCollapsedStates()
            )
            expect(state.dimensionCardCollapsedStates).toEqual({})
        })

        it('should clear dimension list loading states', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionListLoadingStates: {
                    other: { isLoading: true, error: undefined },
                },
            }
            const state = reducer(prevState, clearDimensionListLoadingStates())
            expect(state.dimensionListLoadingStates).toEqual({})
        })

        it('should remove dimension card collapse state', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionCardCollapsedStates: {
                    metadata: false,
                    other: true,
                },
            }
            const state = reducer(
                prevState,
                removeDimensionCardCollapsedState('metadata')
            )
            expect(state.dimensionCardCollapsedStates).toEqual({
                other: true,
            })
        })

        it('should remove dimension list loading state', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionListLoadingStates: {
                    other: { isLoading: true, error: undefined },
                    'event-program-indicators': {
                        isLoading: false,
                        error: undefined,
                    },
                },
            }
            const state = reducer(
                prevState,
                removeDimensionListLoadingState('other')
            )
            expect(state.dimensionListLoadingStates).toEqual({
                'event-program-indicators': {
                    isLoading: false,
                    error: undefined,
                },
            })
        })

        it('should add dimension card collapse state with initial value', () => {
            const state = reducer(
                initialState,
                addDimensionCardCollapsedState('metadata')
            )
            expect(state.dimensionCardCollapsedStates).toEqual({
                metadata: false,
            })
        })

        it('should add dimension list loading state with initial value', () => {
            const state = reducer(
                initialState,
                addDimensionListLoadingState('other')
            )
            expect(state.dimensionListLoadingStates).toEqual({
                other: initialListLoadingState,
            })
        })

        it('should toggle dimension card collapsed state', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionCardCollapsedStates: {
                    metadata: false,
                },
            }

            // First toggle: false -> true
            let state = reducer(
                prevState,
                toggleDimensionCardIsCollapsed('metadata')
            )
            expect(state.dimensionCardCollapsedStates.metadata).toBe(true)

            // Second toggle: true -> false
            state = reducer(state, toggleDimensionCardIsCollapsed('metadata'))
            expect(state.dimensionCardCollapsedStates.metadata).toBe(false)
        })

        it('should throw error when toggling non-existent dimension card', () => {
            expect(() =>
                reducer(
                    initialState,
                    toggleDimensionCardIsCollapsed('metadata')
                )
            ).toThrow('Card collapse state for "metadata" is not initialized')
        })

        it('should set dimension list load start', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionListLoadingStates: {
                    other: {
                        isLoading: false,
                        error: { message: 'old error', type: 'runtime' },
                    },
                },
            }

            const state = reducer(prevState, setDimensionListLoadStart('other'))
            expect(state.dimensionListLoadingStates.other!.isLoading).toBe(true)
            expect(
                state.dimensionListLoadingStates.other!.error
            ).toBeUndefined()
        })

        it('should throw error when setting load start for non-existent dimension list', () => {
            expect(() =>
                reducer(
                    initialState,
                    setDimensionListLoadStart('other' as DimensionListKey)
                )
            ).toThrow('List loading state for "other" is not initialized')
        })

        it('should set dimension list load error', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionListLoadingStates: {
                    other: { isLoading: true, error: undefined },
                },
            }
            const error: EngineError = {
                message: 'test error',
                type: 'runtime',
            }

            const state = reducer(
                prevState,
                setDimensionListLoadError({ id: 'other', error })
            )
            expect(state.dimensionListLoadingStates.other!.isLoading).toBe(
                false
            )
            expect(state.dimensionListLoadingStates.other!.error).toEqual(error)
        })

        it('should throw error when setting load error for non-existent dimension list', () => {
            const error: EngineError = {
                message: 'test error',
                type: 'runtime',
            }
            expect(() =>
                reducer(
                    initialState,
                    setDimensionListLoadError({
                        id: 'other' as DimensionListKey,
                        error,
                    })
                )
            ).toThrow('List loading state for "other" is not initialized')
        })

        it('should set dimension list load success', () => {
            const prevState: DimensionSelectionState = {
                ...initialState,
                dimensionListLoadingStates: {
                    other: { isLoading: true, error: undefined },
                },
            }

            const state = reducer(
                prevState,
                setDimensionListLoadSuccess('other')
            )
            expect(state.dimensionListLoadingStates.other!.isLoading).toBe(
                false
            )
            expect(
                state.dimensionListLoadingStates.other!.error
            ).toBeUndefined()
        })

        it('should throw error when setting load success for non-existent dimension list', () => {
            expect(() =>
                reducer(
                    initialState,
                    setDimensionListLoadSuccess('other' as DimensionListKey)
                )
            ).toThrow('List loading state for "other" is not initialized')
        })

        it('should clear multi selection', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                multiSelectedDimensionIds: ['id1', 'id2'],
            }

            const state = reducer(prevstate, clearMultiSelection())
            expect(state.multiSelectedDimensionIds).toEqual([])
        })

        it('should add item to multi selection', () => {
            const state = reducer(initialState, addItemToMultiSelection('id1'))
            expect(state.multiSelectedDimensionIds).toEqual(['id1'])
        })

        it('should not add duplicate item to multi selection', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                multiSelectedDimensionIds: ['id1', 'id2'],
            }

            const state = reducer(prevstate, addItemToMultiSelection('id1'))
            expect(state.multiSelectedDimensionIds).toEqual(['id1', 'id2'])
        })

        it('should remove item from multi selection', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                multiSelectedDimensionIds: ['id1', 'id2'],
            }
            const state = reducer(
                prevstate,
                removeItemFromMultiSelection('id1')
            )
            expect(state.multiSelectedDimensionIds).toEqual(['id2'])
        })

        it('should toggle item into multi selection when absent', () => {
            const state = reducer(
                initialState,
                toggleItemInMultiSelection('id1')
            )
            expect(state.multiSelectedDimensionIds).toEqual(['id1'])
        })

        it('should toggle item out of multi selection when present', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                multiSelectedDimensionIds: ['id1', 'id2', 'id3'],
            }
            const state = reducer(prevstate, toggleItemInMultiSelection('id2'))
            expect(state.multiSelectedDimensionIds).toEqual(['id1', 'id3'])
        })

        it('should toggle the same item in and out', () => {
            let state = reducer(initialState, toggleItemInMultiSelection('id1'))
            expect(state.multiSelectedDimensionIds).toEqual(['id1'])

            state = reducer(state, toggleItemInMultiSelection('id1'))
            expect(state.multiSelectedDimensionIds).toEqual([])
        })

        it('should toggle a subsection collapsed and open again', () => {
            let state = reducer(
                initialState,
                toggleDimensionSubsectionIsCollapsed('stage1')
            )
            expect(state.dimensionSubsectionCollapsedStates).toEqual({
                stage1: true,
            })

            state = reducer(
                state,
                toggleDimensionSubsectionIsCollapsed('stage1')
            )
            expect(state.dimensionSubsectionCollapsedStates).toEqual({
                stage1: false,
            })
        })

        it('should remove a subsection collapsed state', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                dimensionSubsectionCollapsedStates: {
                    stage1: true,
                    stage2: true,
                },
            }
            const state = reducer(
                prevstate,
                removeDimensionSubsectionCollapsedState('stage1')
            )
            expect(state.dimensionSubsectionCollapsedStates).toEqual({
                stage2: true,
            })
        })

        it('should open a card and its subsection for a search match', () => {
            const prevstate: DimensionSelectionState = {
                ...initialState,
                dimensionCardCollapsedStates: {
                    'event-with-registration': true,
                    enrollment: true,
                },
                dimensionSubsectionCollapsedStates: {
                    stage1: true,
                    stage2: true,
                },
            }
            const state = reducer(
                prevstate,
                expandDimensionCardForSearchMatch({
                    cardKey: 'event-with-registration',
                    subsectionKey: 'stage1',
                })
            )
            expect(state.dimensionCardCollapsedStates).toEqual({
                'event-with-registration': false,
                enrollment: true,
            })
            expect(state.dimensionSubsectionCollapsedStates).toEqual({
                stage2: true,
            })
        })

        it('should not add an unregistered card for a search match', () => {
            const state = reducer(
                initialState,
                expandDimensionCardForSearchMatch({ cardKey: 'enrollment' })
            )
            expect(state.dimensionCardCollapsedStates).toEqual({})
        })

        it('should set and remove the results of a list in a card', () => {
            const results = { searchTerm: 'we', filter: null, hasResults: true }
            const withResults = reducer(
                initialState,
                setDimensionListResults({
                    cardKey: 'event-with-registration',
                    listId: 'stage1',
                    results,
                })
            )
            expect(withResults.dimensionListResults).toEqual({
                'event-with-registration': { stage1: results },
            })

            const withoutResults = reducer(
                withResults,
                removeDimensionListResults({
                    cardKey: 'event-with-registration',
                    listId: 'stage1',
                })
            )
            expect(withoutResults.dimensionListResults).toEqual({
                'event-with-registration': {},
            })
        })
    })

    describe('getDimensionCardSearchResults', () => {
        const CARD = 'event-with-registration'
        const resultsFor = (searchTerm: string, hasResults: boolean) => ({
            searchTerm,
            filter: null,
            hasResults,
        })

        it('is noSearch without a search or filter', () => {
            const state = createRootState({
                dimensionListResults: { [CARD]: { stage1: null } },
            })
            expect(getDimensionCardSearchResults(state, CARD)).toBe('noSearch')
        })

        it('is pending while a list waits for its first response', () => {
            const state = createRootState({
                searchTerm: 'we',
                dimensionListResults: {
                    [CARD]: { stage1: resultsFor('we', true), stage2: null },
                },
            })
            expect(getDimensionCardSearchResults(state, CARD)).toBe('pending')
        })

        it('is pending while a list shows the results of another search', () => {
            const state = createRootState({
                searchTerm: 'wei',
                dimensionListResults: {
                    [CARD]: {
                        stage1: resultsFor('wei', false),
                        stage2: resultsFor('we', true),
                    },
                },
            })
            expect(getDimensionCardSearchResults(state, CARD)).toBe('pending')
        })

        it('is pending before the card has any list', () => {
            const state = createRootState({ searchTerm: 'we' })
            expect(getDimensionCardSearchResults(state, CARD)).toBe('pending')
        })

        it('is found when any list has results for the current search', () => {
            const state = createRootState({
                searchTerm: 'we',
                dimensionListResults: {
                    [CARD]: {
                        stage1: resultsFor('we', false),
                        stage2: resultsFor('we', true),
                    },
                },
            })
            expect(getDimensionCardSearchResults(state, CARD)).toBe('found')
        })

        it('is notFound when no list has results for the current filter', () => {
            const state = createRootState({
                filter: 'DATA_ELEMENT',
                dimensionListResults: {
                    [CARD]: {
                        stage1: {
                            searchTerm: '',
                            filter: 'DATA_ELEMENT',
                            hasResults: false,
                        },
                    },
                },
            })
            expect(getDimensionCardSearchResults(state, CARD)).toBe('notFound')
        })
    })

    describe('selectors', () => {
        it('should treat a subsection without state as open', () => {
            const state = createRootState({
                dimensionSubsectionCollapsedStates: { stage1: true },
            })
            expect(isDimensionSubsectionCollapsed(state, 'stage1')).toBe(true)
            expect(isDimensionSubsectionCollapsed(state, 'stage2')).toBe(false)
        })

        it('should get data source ID', () => {
            const state = createRootState({ dataSourceId: 'test' })
            expect(getDataSourceId(state)).toEqual('test')
        })

        it('should get is selected data source for a provided data source ID', () => {
            const state = createRootState({ dataSourceId: 'test' })
            expect(isSelectedDataSourceId(state, 'test')).toEqual(true)
        })

        it('should get search term', () => {
            const state = createRootState({ searchTerm: 'test' })
            expect(getSearchTerm(state)).toBe('test')
        })

        it('should get filter', () => {
            const state = createRootState({ filter: 'DATA_ELEMENT' })
            expect(getFilter(state)).toBe('DATA_ELEMENT')
        })

        it('should get are all dimension cards collapsed when all are collapsed', () => {
            const state = createRootState({
                dimensionCardCollapsedStates: {
                    metadata: true,
                    other: true,
                },
            })
            expect(areAllDimensionCardsCollapsed(state)).toBe(true)
        })

        it('should get are all dimension cards collapsed when some are not collapsed', () => {
            const state = createRootState({
                dimensionCardCollapsedStates: {
                    metadata: true,
                    other: false,
                },
            })
            expect(areAllDimensionCardsCollapsed(state)).toBe(false)
        })

        it('should get are all dimension cards collapsed when none exist', () => {
            const state = createRootState({
                dimensionCardCollapsedStates: {},
            })
            expect(areAllDimensionCardsCollapsed(state)).toBe(false)
        })

        it('should detect if any dimension list is loading', () => {
            const stateWithLoading = createRootState({
                dimensionListLoadingStates: {
                    other: { isLoading: false, error: undefined },
                    'event-program-indicators': {
                        isLoading: true,
                        error: undefined,
                    },
                },
            })
            expect(isAnyDimensionListLoading(stateWithLoading)).toBe(true)

            const stateWithoutLoading = createRootState({
                dimensionListLoadingStates: {
                    other: { isLoading: false, error: undefined },
                    'event-program-indicators': {
                        isLoading: false,
                        error: undefined,
                    },
                },
            })
            expect(isAnyDimensionListLoading(stateWithoutLoading)).toBe(false)
        })

        it('should get all dimension list load errors', () => {
            const error1: EngineError = {
                message: 'error 1',
                type: 'runtime',
            }
            const error2: EngineError = {
                message: 'error 2',
                type: 'runtime',
            }

            const state = createRootState({
                dimensionListLoadingStates: {
                    other: {
                        isLoading: false,
                        error: error1,
                    },
                    'event-program-indicators': {
                        isLoading: false,
                        error: undefined,
                    },
                    'tracked-entity-type': {
                        isLoading: false,
                        error: error2,
                    },
                },
            })

            const errors = getAllDimensionListLoadErrors(state)
            expect(errors).toEqual([
                { listKey: 'other', error: error1 },
                { listKey: 'tracked-entity-type', error: error2 },
            ])
        })

        it('should check if dimension card is collapsed', () => {
            const state = createRootState({
                dimensionCardCollapsedStates: {
                    metadata: true,
                    other: false,
                },
            })

            expect(
                isDimensionCardCollapsed(state, 'metadata' as DimensionCardKey)
            ).toBe(true)
            expect(
                isDimensionCardCollapsed(state, 'other' as DimensionCardKey)
            ).toBe(false)
            expect(
                isDimensionCardCollapsed(
                    state,
                    'enrollment' as DimensionCardKey
                )
            ).toBe(false)
        })

        it('should check if dimension list is loading', () => {
            const state = createRootState({
                dimensionListLoadingStates: {
                    other: { isLoading: true, error: undefined },
                    'event-program-indicators': {
                        isLoading: false,
                        error: undefined,
                    },
                },
            })

            expect(
                isDimensionListLoading(state, 'other' as DimensionListKey)
            ).toBe(true)
            expect(
                isDimensionListLoading(
                    state,
                    'event-program-indicators' as DimensionListKey
                )
            ).toBe(false)
            expect(
                isDimensionListLoading(state, 'metadata' as DimensionListKey)
            ).toBe(false)
        })

        it('should get dimension list error', () => {
            const error: EngineError = {
                message: 'test error',
                type: 'runtime',
            }

            const state = createRootState({
                dimensionListLoadingStates: {
                    other: { isLoading: false, error },
                    'event-program-indicators': {
                        isLoading: false,
                        error: undefined,
                    },
                },
            })

            expect(
                getDimensionListError(state, 'other' as DimensionListKey)
            ).toEqual(error)
            expect(
                getDimensionListError(
                    state,
                    'event-program-indicators' as DimensionListKey
                )
            ).toBeUndefined()
            expect(
                getDimensionListError(state, 'metadata' as DimensionListKey)
            ).toBeUndefined()
        })

        it('should handle undefined dimension list key for loading state', () => {
            const state = createRootState({
                dimensionListLoadingStates: {
                    other: { isLoading: true, error: undefined },
                },
            })

            expect(isDimensionListLoading(state, undefined)).toBe(false)
            expect(
                isDimensionListLoading(state, 'other' as DimensionListKey)
            ).toBe(true)
        })

        it('should handle undefined dimension list key for error state', () => {
            const error: EngineError = {
                message: 'test error',
                type: 'runtime',
            }

            const state = createRootState({
                dimensionListLoadingStates: {
                    other: { isLoading: false, error },
                },
            })

            expect(getDimensionListError(state, undefined)).toBeUndefined()
            expect(
                getDimensionListError(state, 'other' as DimensionListKey)
            ).toEqual(error)
        })

        it('should get multi selected dimension ids', () => {
            const state = createRootState({
                multiSelectedDimensionIds: ['id1', 'id2'],
            })
            expect(getMultiSelectedDimensionIds(state)).toEqual(['id1', 'id2'])
        })

        it('should return empty array when no multi selection', () => {
            const state = createRootState({
                multiSelectedDimensionIds: [],
            })
            expect(getMultiSelectedDimensionIds(state)).toEqual([])
        })

        it('should detect multi selecting', () => {
            const stateMultiSelecting = createRootState({
                multiSelectedDimensionIds: ['id1', 'id2'],
            })
            expect(isMultiSelecting(stateMultiSelecting)).toBe(true)

            const stateSingleSelection = createRootState({
                multiSelectedDimensionIds: ['id1'],
            })
            expect(isMultiSelecting(stateSingleSelection)).toBe(false)

            const stateNoSelection = createRootState({
                multiSelectedDimensionIds: [],
            })
            expect(isMultiSelecting(stateNoSelection)).toBe(false)
        })

        it('should check if dimension is multi selected', () => {
            const state = createRootState({
                multiSelectedDimensionIds: ['id1', 'id2', 'id3'],
            })

            expect(isDimensionMultiSelected(state, 'id1')).toBe(true)
            expect(isDimensionMultiSelected(state, 'id2')).toBe(true)
            expect(isDimensionMultiSelected(state, 'id4')).toBe(false)
        })
    })
})

import type { EngineError } from '@api/parse-engine-error'
import { isObject } from '@modules/utils/guards'
import type { PayloadAction } from '@reduxjs/toolkit'
import { createSelector, createSlice } from '@reduxjs/toolkit'
import type {
    DataSourceFilter,
    DimensionCardKey,
    DimensionListKey,
} from '@types'

type DimensionCardCollapsedStates = Partial<Record<DimensionCardKey, boolean>>
type DimensionSubsectionCollapsedStates = Record<string, boolean>
type DimensionListLoadingState = {
    isLoading: boolean
    error?: EngineError
}
type DimensionListLoadingStates = Partial<
    Record<DimensionListKey, DimensionListLoadingState>
>
type AllListLoadErrors = Array<{ listKey: string; error: EngineError }>
/* The search and filter a list's shown items are for, or null while the list
 * waits for its first response. */
export type DimensionListResults = {
    searchTerm: string
    filter: DataSourceFilter | null
    hasResults: boolean
} | null
type DimensionListResultsByCard = Partial<
    Record<DimensionCardKey, Record<string, DimensionListResults>>
>
export type DimensionCardSearchResults =
    'noSearch' | 'pending' | 'found' | 'notFound'

export interface DimensionSelectionState {
    dataSourceId: string | null
    searchTerm: string
    filter: DataSourceFilter | null
    dimensionCardCollapsedStates: DimensionCardCollapsedStates
    dimensionSubsectionCollapsedStates: DimensionSubsectionCollapsedStates
    dimensionListLoadingStates: DimensionListLoadingStates
    dimensionListResults: DimensionListResultsByCard
    multiSelectedDimensionIds: Array<string>
}

export const initialState: DimensionSelectionState = {
    dataSourceId: null,
    searchTerm: '',
    filter: null,
    dimensionCardCollapsedStates: {},
    dimensionSubsectionCollapsedStates: {},
    dimensionListLoadingStates: {},
    dimensionListResults: {},
    multiSelectedDimensionIds: [],
}

export const initialListLoadingState: DimensionListLoadingState = {
    isLoading: false,
    error: undefined,
}

const isValidCardCollapsedState = (state: unknown): state is boolean =>
    typeof state === 'boolean'

const isValidListLoadingState = (
    state: unknown
): state is DimensionListLoadingState =>
    isObject(state) &&
    'isLoading' in state &&
    typeof (state as DimensionListLoadingState).isLoading === 'boolean'

const getDimensionListLoadingStateErrorMessage = (key: string) =>
    `List loading state for "${key}" is not initialized. Call addDimensionListLoadingState first.`

export const dimensionSelectionSlice = createSlice({
    name: 'dimensionSelection',
    initialState,
    reducers: {
        clearDataSourceId: (state) => {
            state.dataSourceId = null
        },
        setDataSourceId: (state, action: PayloadAction<string>) => {
            /* The cards of every program share their keys, so the previous
             * program's results would decide the new cards' first render. */
            if (state.dataSourceId !== action.payload) {
                state.dimensionListResults = initialState.dimensionListResults
            }
            state.dataSourceId = action.payload
        },
        clearSearchTerm: (state) => {
            state.searchTerm = initialState.searchTerm
        },
        setSearchTerm: (state, action: PayloadAction<string>) => {
            state.searchTerm = action.payload
        },
        clearFilter: (state) => {
            state.filter = initialState.filter
        },
        setFilter: (state, action: PayloadAction<DataSourceFilter>) => {
            state.filter = action.payload
        },
        clearDimensionCardCollapsedStates: (state) => {
            state.dimensionCardCollapsedStates =
                initialState.dimensionCardCollapsedStates
        },
        clearDimensionListLoadingStates: (state) => {
            state.dimensionListLoadingStates =
                initialState.dimensionListLoadingStates
        },
        removeDimensionCardCollapsedState: (
            state,
            action: PayloadAction<DimensionCardKey>
        ) => {
            delete state.dimensionCardCollapsedStates[action.payload]
        },
        removeDimensionListLoadingState: (
            state,
            action: PayloadAction<DimensionListKey>
        ) => {
            delete state.dimensionListLoadingStates[action.payload]
        },
        addDimensionCardCollapsedState: (
            state,
            action: PayloadAction<DimensionCardKey>
        ) => {
            state.dimensionCardCollapsedStates[action.payload] = false
        },
        addDimensionListLoadingState: (
            state,
            action: PayloadAction<DimensionListKey>
        ) => {
            state.dimensionListLoadingStates[action.payload] =
                initialListLoadingState
        },
        toggleAllDimensionCardsIsCollapsed: (state) => {
            const dimensionCardCollapsedStatesKeys = Object.keys(
                state.dimensionCardCollapsedStates
            )
            // When there are no groups, they cannot be collapsed
            if (dimensionCardCollapsedStatesKeys.length === 0) {
                return
            }
            const areAllCollapsed = dimensionCardCollapsedStatesKeys.every(
                (key) =>
                    state.dimensionCardCollapsedStates[key as DimensionCardKey]
            )
            dimensionCardCollapsedStatesKeys.forEach((key) => {
                state.dimensionCardCollapsedStates[key as DimensionCardKey] =
                    !areAllCollapsed
            })
        },
        toggleDimensionCardIsCollapsed: (
            state,
            action: PayloadAction<DimensionCardKey>
        ) => {
            const collapsedState =
                state.dimensionCardCollapsedStates[action.payload]
            if (!isValidCardCollapsedState(collapsedState)) {
                throw new Error(
                    `Card collapse state for "${action.payload}" is not initialized. Call addDimensionCardCollapsedState first.`
                )
            }
            state.dimensionCardCollapsedStates[action.payload] = !collapsedState
        },
        setDimensionCardCollapsed: (
            state,
            action: PayloadAction<{
                cardKey: DimensionCardKey
                collapsed: boolean
            }>
        ) => {
            const { cardKey, collapsed } = action.payload
            if (cardKey in state.dimensionCardCollapsedStates) {
                state.dimensionCardCollapsedStates[cardKey] = collapsed
            }
        },
        toggleDimensionSubsectionIsCollapsed: (
            state,
            action: PayloadAction<string>
        ) => {
            state.dimensionSubsectionCollapsedStates[action.payload] =
                !state.dimensionSubsectionCollapsedStates[action.payload]
        },
        removeDimensionSubsectionCollapsedState: (
            state,
            action: PayloadAction<string>
        ) => {
            delete state.dimensionSubsectionCollapsedStates[action.payload]
        },
        expandDimensionCardForSearchMatch: (
            state,
            action: PayloadAction<{
                cardKey: DimensionCardKey
                subsectionKey?: string
            }>
        ) => {
            const { cardKey, subsectionKey } = action.payload
            if (cardKey in state.dimensionCardCollapsedStates) {
                state.dimensionCardCollapsedStates[cardKey] = false
            }
            if (subsectionKey) {
                delete state.dimensionSubsectionCollapsedStates[subsectionKey]
            }
        },
        setDimensionListResults: (
            state,
            action: PayloadAction<{
                cardKey: DimensionCardKey
                listId: string
                results: DimensionListResults
            }>
        ) => {
            const { cardKey, listId, results } = action.payload
            state.dimensionListResults[cardKey] ??= {}
            state.dimensionListResults[cardKey][listId] = results
        },
        removeDimensionListResults: (
            state,
            action: PayloadAction<{ cardKey: DimensionCardKey; listId: string }>
        ) => {
            const { cardKey, listId } = action.payload
            delete state.dimensionListResults[cardKey]?.[listId]
        },
        setDimensionListLoadStart: (
            state,
            action: PayloadAction<DimensionListKey>
        ) => {
            const loadingState =
                state.dimensionListLoadingStates[action.payload]
            if (!isValidListLoadingState(loadingState)) {
                throw new Error(
                    getDimensionListLoadingStateErrorMessage(action.payload)
                )
            }
            loadingState.isLoading = true
            loadingState.error = undefined
        },
        setDimensionListLoadError: (
            state,
            action: PayloadAction<{ id: DimensionListKey; error: EngineError }>
        ) => {
            const loadingState =
                state.dimensionListLoadingStates[action.payload.id]
            if (!isValidListLoadingState(loadingState)) {
                throw new Error(
                    getDimensionListLoadingStateErrorMessage(action.payload.id)
                )
            }
            loadingState.isLoading = false
            loadingState.error = action.payload.error
        },
        setDimensionListLoadSuccess: (
            state,
            action: PayloadAction<DimensionListKey>
        ) => {
            const loadingState =
                state.dimensionListLoadingStates[action.payload]
            if (!isValidListLoadingState(loadingState)) {
                throw new Error(
                    getDimensionListLoadingStateErrorMessage(action.payload)
                )
            }
            loadingState.isLoading = false
            loadingState.error = undefined
        },
        clearMultiSelection: (state) => {
            state.multiSelectedDimensionIds = []
        },
        addItemToMultiSelection: (state, action: PayloadAction<string>) => {
            if (!state.multiSelectedDimensionIds.includes(action.payload)) {
                state.multiSelectedDimensionIds.push(action.payload)
            }
        },
        removeItemFromMultiSelection: (
            state,
            action: PayloadAction<string>
        ) => {
            state.multiSelectedDimensionIds =
                state.multiSelectedDimensionIds.filter(
                    (id) => id !== action.payload
                )
        },
        toggleItemInMultiSelection: (state, action: PayloadAction<string>) => {
            const index = state.multiSelectedDimensionIds.indexOf(
                action.payload
            )
            if (index === -1) {
                state.multiSelectedDimensionIds.push(action.payload)
            } else {
                state.multiSelectedDimensionIds.splice(index, 1)
            }
        },
    },
    selectors: {
        getDataSourceId: (state) => state.dataSourceId,
        isSelectedDataSourceId: (state, id: string) =>
            state.dataSourceId === id,
        getSearchTerm: (state) => state.searchTerm,
        getFilter: (state) => state.filter,
        areAllDimensionCardsCollapsed: createSelector(
            (state: DimensionSelectionState) =>
                state.dimensionCardCollapsedStates,
            (dimensionCardCollapsedStates) => {
                const values = Object.values(dimensionCardCollapsedStates)
                // When there are no cards, they cannot be collapsed
                if (values.length === 0) {
                    return false
                }
                return values.every(Boolean)
            }
        ),
        isAnyDimensionListLoading: createSelector(
            (state: DimensionSelectionState) =>
                state.dimensionListLoadingStates,
            (dimensionListLoadingStates) =>
                Object.values(dimensionListLoadingStates).some(
                    (dimensionListLoadingState) =>
                        dimensionListLoadingState!.isLoading
                )
        ),
        getAllDimensionListLoadErrors: createSelector(
            (state: DimensionSelectionState) =>
                state.dimensionListLoadingStates,
            (dimensionListLoadingStates): AllListLoadErrors =>
                Object.entries(
                    dimensionListLoadingStates
                ).reduce<AllListLoadErrors>(
                    (allErrors, [key, dimensionListLoadingState]) => {
                        if (dimensionListLoadingState!.error) {
                            allErrors.push({
                                listKey: key,
                                error: dimensionListLoadingState!.error,
                            })
                        }
                        return allErrors
                    },
                    []
                )
        ),
        /* Whether the search and filter have results in any of the card's
         * lists, once every list shows the items for the current ones. */
        getDimensionCardSearchResults: (
            state,
            cardKey: DimensionCardKey
        ): DimensionCardSearchResults => {
            const { searchTerm, filter } = state
            if (searchTerm === '' && filter === null) {
                return 'noSearch'
            }
            const listResults = Object.values(
                state.dimensionListResults[cardKey] ?? {}
            )
            const isCurrent = listResults.every(
                (results) =>
                    results?.searchTerm === searchTerm &&
                    results.filter === filter
            )
            if (listResults.length === 0 || !isCurrent) {
                return 'pending'
            }
            return listResults.some((results) => results?.hasResults)
                ? 'found'
                : 'notFound'
        },
        isDimensionCardCollapsed: (state, key: DimensionCardKey) =>
            !!state.dimensionCardCollapsedStates[key],
        isDimensionSubsectionCollapsed: (state, key: string) =>
            !!state.dimensionSubsectionCollapsedStates[key],
        isDimensionListLoading: (state, key?: DimensionListKey) =>
            key
                ? (state.dimensionListLoadingStates[key]?.isLoading ?? false)
                : false,
        getDimensionListError: (state, key?: DimensionListKey) =>
            key ? state.dimensionListLoadingStates[key]?.error : undefined,
        getMultiSelectedDimensionIds: (state) =>
            state.multiSelectedDimensionIds,
        isMultiSelecting: (state) => state.multiSelectedDimensionIds.length > 1,
        isDimensionMultiSelected: (state, dimensionId: string) =>
            state.multiSelectedDimensionIds.includes(dimensionId),
    },
})

export const {
    clearDataSourceId,
    setDataSourceId,
    clearSearchTerm,
    setSearchTerm,
    clearFilter,
    setFilter,
    clearDimensionCardCollapsedStates,
    clearDimensionListLoadingStates,
    removeDimensionCardCollapsedState,
    removeDimensionListLoadingState,
    addDimensionCardCollapsedState,
    addDimensionListLoadingState,
    toggleAllDimensionCardsIsCollapsed,
    toggleDimensionCardIsCollapsed,
    setDimensionCardCollapsed,
    toggleDimensionSubsectionIsCollapsed,
    removeDimensionSubsectionCollapsedState,
    expandDimensionCardForSearchMatch,
    setDimensionListResults,
    removeDimensionListResults,
    setDimensionListLoadStart,
    setDimensionListLoadError,
    setDimensionListLoadSuccess,
    clearMultiSelection,
    addItemToMultiSelection,
    removeItemFromMultiSelection,
    toggleItemInMultiSelection,
} = dimensionSelectionSlice.actions
export const {
    getDataSourceId,
    isSelectedDataSourceId,
    getSearchTerm,
    getFilter,
    areAllDimensionCardsCollapsed,
    getDimensionCardSearchResults,
    isAnyDimensionListLoading,
    getAllDimensionListLoadErrors,
    isDimensionCardCollapsed,
    isDimensionSubsectionCollapsed,
    isDimensionListLoading,
    getDimensionListError,
    getMultiSelectedDimensionIds,
    isMultiSelecting,
    isDimensionMultiSelected,
} = dimensionSelectionSlice.selectors

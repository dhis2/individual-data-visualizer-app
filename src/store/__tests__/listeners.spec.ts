import type { EngineError } from '@api/parse-engine-error'
import { getSidebarWidthFromLocalStorage } from '@components/sidebar/local-storage'
import { getLastUsedVisualizationTypeFromLocalStorage } from '@modules/visualization/local-storage'
import { configureStore, createAsyncThunk } from '@reduxjs/toolkit'
import { currentVisSlice } from '@store/current-vis-slice'
import { registerAppListeners } from '@store/listeners'
import { getUnauthorizedError, loaderSlice } from '@store/loader-slice'
import {
    resetUiSidebarWidth,
    setUiActiveDimensionModal,
    setUiSidebarWidth,
    uiSlice,
} from '@store/ui-slice'
import type { AppCachedData } from '@types'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createAppCachedDataMiddleware } from '../middleware-app-cached-data'
import { listenerMiddleware } from '../middleware-listener'
import { navigationSlice, setNavigationState } from '../navigation-slice'
import type { NavigationState } from '../navigation-slice'
import {
    tClearVisualization,
    tLoadSavedVisualization,
    tSeedDefaultGrouping,
} from '../thunks'
import {
    addVisUiConfigLayoutDimension,
    setVisUiConfigOption,
    setVisUiConfigOutputType,
    setVisUiConfigVisualizationType,
    visUiConfigSlice,
} from '../vis-ui-config-slice'

vi.mock('../thunks', () => ({
    tClearVisualization: vi.fn(() => ({ type: 'mock/tClearVisualization' })),
    tLoadSavedVisualization: vi.fn(() => ({
        type: 'mock/tLoadSavedVisualization',
    })),
    tSeedDefaultGrouping: vi.fn(() => ({ type: 'mock/tSeedDefaultGrouping' })),
}))

const createStore = (
    visualizationId: NavigationState['visualizationId'],
    loadedVisualizationId?: string
) =>
    configureStore({
        reducer: {
            navigation: navigationSlice.reducer,
            currentVis: currentVisSlice.reducer,
        },
        preloadedState: {
            navigation: {
                visualizationId,
                interpretationId: null,
                pendingNavigation: null,
            },
            currentVis: loadedVisualizationId
                ? ({ id: loadedVisualizationId } as never)
                : {},
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware().prepend(listenerMiddleware.middleware),
    })

describe('navigationSlice listener', () => {
    beforeEach(() => {
        listenerMiddleware.clearListeners()
        registerAppListeners()
        vi.mocked(tClearVisualization).mockClear()
        vi.mocked(tLoadSavedVisualization).mockClear()
    })

    it('clears and loads when visualizationId changes from one existing id to another', async () => {
        const store = createStore('vis-a')

        store.dispatch(setNavigationState({ visualizationId: 'vis-b' }))
        await Promise.resolve()

        expect(tClearVisualization).toHaveBeenCalledTimes(1)
        expect(tLoadSavedVisualization).toHaveBeenCalledWith({
            id: 'vis-b',
            updateStatistics: true,
        })
    })

    it('clears but does not load when transitioning from an existing id to "new"', async () => {
        const store = createStore('vis-a')

        store.dispatch(setNavigationState({ visualizationId: 'new' }))
        await Promise.resolve()

        expect(tClearVisualization).toHaveBeenCalledTimes(1)
        expect(tLoadSavedVisualization).not.toHaveBeenCalled()
    })

    it('clears when "new" is dispatched while already on "new"', async () => {
        const store = createStore('new')

        store.dispatch(setNavigationState({ visualizationId: 'new' }))
        await Promise.resolve()

        expect(tClearVisualization).toHaveBeenCalledTimes(1)
        expect(tLoadSavedVisualization).not.toHaveBeenCalled()
    })

    it('does nothing when navigating to the visualization already loaded', async () => {
        const store = createStore('new', 'vis-b')

        store.dispatch(setNavigationState({ visualizationId: 'vis-b' }))
        await Promise.resolve()

        expect(tClearVisualization).not.toHaveBeenCalled()
        expect(tLoadSavedVisualization).not.toHaveBeenCalled()
    })

    it('does nothing when the same existing visualizationId is dispatched again', async () => {
        const store = createStore('vis-a')

        store.dispatch(setNavigationState({ visualizationId: 'vis-a' }))
        await Promise.resolve()

        expect(tClearVisualization).not.toHaveBeenCalled()
        expect(tLoadSavedVisualization).not.toHaveBeenCalled()
    })
})

describe('visUiConfig visualization type listener', () => {
    const createVisUiConfigStore = () =>
        configureStore({
            reducer: { visUiConfig: visUiConfigSlice.reducer },
            middleware: (getDefaultMiddleware) =>
                getDefaultMiddleware().prepend(listenerMiddleware.middleware),
        })

    beforeEach(() => {
        listenerMiddleware.clearListeners()
        registerAppListeners()
    })

    it('stores the chosen visualization type as the last used one', async () => {
        const store = createVisUiConfigStore()

        store.dispatch(setVisUiConfigVisualizationType('PIVOT_TABLE'))
        await Promise.resolve()

        expect(getLastUsedVisualizationTypeFromLocalStorage()).toBe(
            'PIVOT_TABLE'
        )
    })

    it('resets the title to auto generated when the visualization type changes', async () => {
        const store = createVisUiConfigStore()
        store.dispatch(setVisUiConfigOption({ key: 'title', value: 'Mine' }))

        store.dispatch(setVisUiConfigVisualizationType('PIVOT_TABLE'))
        await Promise.resolve()

        expect(store.getState().visUiConfig.options.title).toBe('')
        expect(store.getState().visUiConfig.options.hideTitle).toBe(false)
    })

    it('keeps a hidden title hidden when the visualization type changes', async () => {
        const store = createVisUiConfigStore()
        store.dispatch(setVisUiConfigOption({ key: 'hideTitle', value: true }))

        store.dispatch(setVisUiConfigVisualizationType('PIVOT_TABLE'))
        await Promise.resolve()

        expect(store.getState().visUiConfig.options.hideTitle).toBe(true)
    })

    it('leaves the title alone when the output type changes', async () => {
        const store = createVisUiConfigStore()
        store.dispatch(setVisUiConfigOption({ key: 'title', value: 'Mine' }))

        store.dispatch(setVisUiConfigOutputType('ENROLLMENT'))
        await Promise.resolve()

        expect(store.getState().visUiConfig.options.title).toBe('Mine')
    })
})

describe('default grouping listener', () => {
    const appCachedData = {
        systemSettings: { relativePeriod: 'LAST_12_MONTHS' },
    } as unknown as AppCachedData

    const createGroupingStore = (filters: string[] = []) =>
        configureStore({
            reducer: {
                ui: uiSlice.reducer,
                visUiConfig: visUiConfigSlice.reducer,
            },
            preloadedState: {
                visUiConfig: {
                    ...visUiConfigSlice.getInitialState(),
                    layout: { columns: [], rows: [], filters },
                },
            },
            middleware: (getDefaultMiddleware) =>
                getDefaultMiddleware().prepend(
                    createAppCachedDataMiddleware(appCachedData),
                    listenerMiddleware.middleware
                ),
        })

    beforeEach(() => {
        listenerMiddleware.clearListeners()
        registerAppListeners()
    })

    it('seeds a dimension added to the layout', async () => {
        const store = createGroupingStore()

        store.dispatch(
            addVisUiConfigLayoutDimension({
                axis: 'columns',
                dimensionId: 'stage.age',
            })
        )
        await Promise.resolve()

        expect(tSeedDefaultGrouping).toHaveBeenCalledWith(['stage.age'])
    })

    it('seeds a dimension outside the layout when its modal opens', async () => {
        const store = createGroupingStore()

        store.dispatch(setUiActiveDimensionModal('stage.age'))
        await Promise.resolve()

        expect(tSeedDefaultGrouping).toHaveBeenCalledWith(['stage.age'])
    })

    /* The table already shows the dimension's grouping, so opening the modal
     * must not change it. */
    it('leaves a dimension in the layout alone when its modal opens', async () => {
        const store = createGroupingStore(['stage.age'])

        store.dispatch(setUiActiveDimensionModal('stage.age'))
        await Promise.resolve()

        expect(tSeedDefaultGrouping).not.toHaveBeenCalled()
    })
})

describe('ui sidebar width listener', () => {
    beforeEach(() => {
        listenerMiddleware.clearListeners()
        registerAppListeners()
    })

    const createUiStore = () =>
        configureStore({
            reducer: { ui: uiSlice.reducer },
            middleware: (getDefaultMiddleware) =>
                getDefaultMiddleware().prepend(listenerMiddleware.middleware),
        })

    it('stores the picked sidebar width', async () => {
        const store = createUiStore()

        store.dispatch(setUiSidebarWidth(600))
        await Promise.resolve()

        expect(getSidebarWidthFromLocalStorage()).toBe(600)
    })

    it('stores the default sidebar width after a reset', async () => {
        const store = createUiStore()

        store.dispatch(setUiSidebarWidth(600))
        store.dispatch(resetUiSidebarWidth())
        await Promise.resolve()

        expect(getSidebarWidthFromLocalStorage()).toBe(
            uiSlice.getInitialState().sidebarWidth
        )
    })
})

describe('unauthorized error listener', () => {
    beforeEach(() => {
        listenerMiddleware.clearListeners()
        registerAppListeners()
    })

    const createLoaderStore = () =>
        configureStore({
            reducer: { loader: loaderSlice.reducer },
            middleware: (getDefaultMiddleware) =>
                getDefaultMiddleware().prepend(listenerMiddleware.middleware),
        })

    const failingRequest = createAsyncThunk(
        'test/request',
        (error: EngineError, { rejectWithValue }) => rejectWithValue(error)
    )

    it('stores a 401 from a request', async () => {
        const store = createLoaderStore()
        const error: EngineError = {
            type: 'access',
            message: 'Unauthorized',
            httpStatusCode: 401,
        }

        await store.dispatch(failingRequest(error))

        expect(getUnauthorizedError({ loader: store.getState().loader })).toBe(
            error
        )
    })

    it('ignores other request errors', async () => {
        const store = createLoaderStore()

        await store.dispatch(
            failingRequest({
                type: 'access',
                message: 'Forbidden',
                httpStatusCode: 403,
            })
        )

        expect(
            getUnauthorizedError({ loader: store.getState().loader })
        ).toBeNull()
    })
})

import type { EngineError } from '@api/parse-engine-error'
import type { PayloadAction } from '@reduxjs/toolkit'
import { createSlice } from '@reduxjs/toolkit'

export interface LoaderState {
    visualizationLoadError: EngineError | null
    isVisualizationLoading: boolean
    /* Only the load with this id may show its result */
    activeVisualizationLoadId: string | null
    unauthorizedError: EngineError | null
}

export const initialState: LoaderState = {
    visualizationLoadError: null,
    isVisualizationLoading: false,
    activeVisualizationLoadId: null,
    unauthorizedError: null,
}

export const loaderSlice = createSlice({
    name: 'loader',
    initialState,
    reducers: {
        startVisualizationLoad: (state, action: PayloadAction<string>) => {
            state.isVisualizationLoading = true
            state.visualizationLoadError = null
            state.activeVisualizationLoadId = action.payload
        },
        cancelVisualizationLoad: (state) => {
            state.isVisualizationLoading = false
            state.activeVisualizationLoadId = null
        },
        setIsVisualizationLoading: (state, action: PayloadAction<boolean>) => {
            state.isVisualizationLoading = action.payload
            if (action.payload) {
                state.visualizationLoadError = null
            }
        },
        setVisualizationLoadError: (
            state,
            action: PayloadAction<EngineError>
        ) => {
            state.visualizationLoadError = action.payload
        },
        clearVisualizationLoadError: (state) => {
            state.visualizationLoadError = initialState.visualizationLoadError
        },
        setUnauthorizedError: (state, action: PayloadAction<EngineError>) => {
            state.unauthorizedError = action.payload
        },
        clearUnauthorizedError: (state) => {
            state.unauthorizedError = null
        },
    },
    selectors: {
        getIsVisualizationLoading: (state) => state.isVisualizationLoading,
        getVisualizationLoadError: (state) => state.visualizationLoadError,
        getActiveVisualizationLoadId: (state) =>
            state.activeVisualizationLoadId,
        getUnauthorizedError: (state) => state.unauthorizedError,
    },
})

export const {
    startVisualizationLoad,
    cancelVisualizationLoad,
    setIsVisualizationLoading,
    setVisualizationLoadError,
    clearVisualizationLoadError,
    setUnauthorizedError,
    clearUnauthorizedError,
} = loaderSlice.actions
export const {
    getIsVisualizationLoading,
    getVisualizationLoadError,
    getActiveVisualizationLoadId,
    getUnauthorizedError,
} = loaderSlice.selectors

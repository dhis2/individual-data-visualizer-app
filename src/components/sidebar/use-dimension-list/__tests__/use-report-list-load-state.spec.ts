import type { EngineError } from '@api/parse-engine-error'
import { dimensionSelectionSlice } from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { setupStore } from '@test-utils/setup-store'
import { describe, expect, it } from 'vitest'
import { useReportListLoadState } from '../use-report-list-load-state'

type Props = { isFetching: boolean; error?: EngineError }

const renderReport = (initialProps: Props) => {
    const store = setupStore({
        dimensionSelection: dimensionSelectionSlice.reducer,
    })
    let props = initialProps
    const { rerender, unmount } = renderHookWithReduxStoreProvider(
        () => useReportListLoadState('other', props),
        store
    )
    const rerenderWith = (nextProps: Props) => {
        props = nextProps
        rerender()
    }
    const getLoadingState = () =>
        store.getState().dimensionSelection.dimensionListLoadingStates.other
    return { rerenderWith, unmount, getLoadingState }
}

describe('useReportListLoadState', () => {
    it('marks the list as loading while it fetches and as loaded after', () => {
        const { rerenderWith, getLoadingState } = renderReport({
            isFetching: true,
        })
        expect(getLoadingState()).toEqual({ isLoading: true })

        rerenderWith({ isFetching: false })

        expect(getLoadingState()?.isLoading).toBe(false)
        expect(getLoadingState()?.error).toBeUndefined()
    })

    it('reports the error of a failed fetch', () => {
        const error = { message: 'Boom' } as EngineError

        const { getLoadingState } = renderReport({ isFetching: false, error })

        expect(getLoadingState()).toEqual({ isLoading: false, error })
    })

    it('removes the list from the loading states on unmount', () => {
        const { unmount, getLoadingState } = renderReport({
            isFetching: false,
        })
        expect(getLoadingState()).toBeDefined()

        unmount()

        expect(getLoadingState()).toBeUndefined()
    })
})

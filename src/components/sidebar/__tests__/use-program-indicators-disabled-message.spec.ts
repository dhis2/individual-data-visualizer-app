import { useProgramIndicatorsDisabledMessage } from '@components/sidebar/use-program-indicators-disabled-message'
import {
    initialState as visUiConfigInitialState,
    visUiConfigSlice,
} from '@store/vis-ui-config-slice'
import { renderHookWithAppWrapper } from '@test-utils/app-wrapper'
import type { VisualizationType } from '@types'
import { describe, expect, it } from 'vitest'

const renderForVisType = (visualizationType: VisualizationType) =>
    renderHookWithAppWrapper(() => useProgramIndicatorsDisabledMessage(), {
        partialStore: {
            reducer: { visUiConfig: visUiConfigSlice.reducer },
            preloadedState: {
                visUiConfig: { ...visUiConfigInitialState, visualizationType },
            },
        },
    })

describe('useProgramIndicatorsDisabledMessage', () => {
    it('returns nothing in a line list', async () => {
        const { result } = await renderForVisType('LINE_LIST')
        expect(result.current).toBeUndefined()
    })

    it('explains why program indicators cannot be used in a pivot table', async () => {
        const { result } = await renderForVisType('PIVOT_TABLE')
        expect(result.current).toBe(
            'Program indicators cannot be used in a Pivot table.'
        )
    })
})

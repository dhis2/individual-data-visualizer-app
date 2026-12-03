import { useDimensionLayoutBlockedMessage } from '@hooks'
import {
    initialState as dimensionSelectionInitialState,
    dimensionSelectionSlice,
} from '@store/dimensions-selection-slice'
import {
    initialState as visUiConfigInitialState,
    visUiConfigSlice,
} from '@store/vis-ui-config-slice'
import { renderHookWithAppWrapper } from '@test-utils/app-wrapper'
import type {
    DimensionMetadataItem,
    InitialMetadataItems,
    RootState,
} from '@types'
import deepmerge from 'deepmerge'
import { describe, expect, it } from 'vitest'

const trackerProgramMetadata = {
    progA: {
        id: 'progA',
        name: 'Tracker A',
        programType: 'WITH_REGISTRATION',
        trackedEntityType: { id: 'tetA', name: 'Person' },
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

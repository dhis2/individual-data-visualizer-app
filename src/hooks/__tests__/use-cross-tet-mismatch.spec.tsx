import { useCrossTetMismatch } from '@hooks'
import {
    initialState as dimensionSelectionInitialState,
    dimensionSelectionSlice,
} from '@store/dimensions-selection-slice'
import {
    initialState as visUiConfigInitialState,
    visUiConfigSlice,
} from '@store/vis-ui-config-slice'
import { renderHookWithAppWrapper } from '@test-utils/app-wrapper'
import type { InitialMetadataItems, RootState } from '@types'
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

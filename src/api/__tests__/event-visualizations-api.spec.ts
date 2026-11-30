import { api } from '@api/api'
import { eventVisualizationsApi } from '@api/event-visualizations-api'
import { configureStore } from '@reduxjs/toolkit'
import type {
    CurrentVisualization,
    DataEngine,
    SavedVisualization,
} from '@types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const visualization = {
    id: 'vis-1',
    name: 'My line list',
    type: 'LINE_LIST',
    outputType: 'EVENT',
    columns: [],
    rows: [],
    filters: [],
} as unknown as SavedVisualization

const setup = () => {
    const engine = {
        query: vi.fn().mockResolvedValue({
            eventVisualization: { subscribers: [], name: 'My line list' },
        }),
        mutate: vi.fn().mockResolvedValue({ response: { uid: 'vis-1' } }),
    }
    const store = configureStore({
        reducer: { [api.reducerPath]: api.reducer },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                thunk: {
                    extraArgument: { engine: engine as unknown as DataEngine },
                },
                serializableCheck: false,
            }).concat(api.middleware),
    })

    return { engine, store }
}

/* The api replaces translations and sharing with what the payload carries
 * unless told to skip them, and the app never sends either. */
const keepTranslationsAndSharing = {
    skipTranslation: true,
    skipSharing: true,
}

describe('eventVisualizationsApi mutations', () => {
    let engine: ReturnType<typeof setup>['engine']
    let store: ReturnType<typeof setup>['store']

    beforeEach(() => {
        ;({ engine, store } = setup())
    })

    it('creates a visualization without touching translations and sharing', async () => {
        const result = await store.dispatch(
            eventVisualizationsApi.endpoints.createVisualization.initiate(
                visualization as unknown as CurrentVisualization
            )
        )

        expect(result.data).toBe('vis-1')
        expect(engine.mutate).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'create',
                params: keepTranslationsAndSharing,
            })
        )
    })

    it('updates a visualization without touching translations and sharing', async () => {
        const result = await store.dispatch(
            eventVisualizationsApi.endpoints.updateVisualization.initiate(
                visualization
            )
        )

        expect(result.data).toBe('vis-1')
        expect(engine.mutate).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'update',
                id: 'vis-1',
                params: keepTranslationsAndSharing,
            })
        )
    })

    it('renames a visualization without touching translations and sharing', async () => {
        const result = await store.dispatch(
            eventVisualizationsApi.endpoints.renameVisualization.initiate({
                visualization: { ...visualization },
                name: 'Renamed',
            })
        )

        expect(result.error).toBeUndefined()
        expect(engine.mutate).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'update',
                id: 'vis-1',
                data: expect.objectContaining({ name: 'Renamed' }),
                params: keepTranslationsAndSharing,
            })
        )
    })
})

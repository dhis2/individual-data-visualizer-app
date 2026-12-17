import { api } from '@api/api'
import { configureStore } from '@reduxjs/toolkit'
import { dimensionSelectionSlice } from '@store/dimensions-selection-slice'
import type { setupStore } from '@test-utils/setup-store'
import { act } from '@testing-library/react'
import type {
    DataSourceFilter,
    DimensionMetadataItem,
    DimensionType,
    SingleQuery,
} from '@types'
import { vi } from 'vitest'

export const API_DELAY = 10
/* RTK Query takes a few more ticks than the engine itself to store a
 * response. */
export const SETTLE_TIME = 50

export const createDimension = (
    id: string,
    dimensionType: DimensionType = 'DATA_ELEMENT',
    name = id
): DimensionMetadataItem => ({
    id,
    dimensionId: id,
    name,
    dimensionType,
})

export const createPage = (
    dimensions: DimensionMetadataItem[],
    page = 1,
    pageCount = 1
) => ({
    dimensions,
    pager: { page, pageCount, pageSize: 10, total: dimensions.length },
})

export type Respond = (query: SingleQuery) => unknown

export const setup = ({
    respond,
    searchTerm = '',
    filter = null,
}: {
    respond: Respond
    searchTerm?: string
    filter?: DataSourceFilter | null
}) => {
    const requests: SingleQuery[] = []
    const engine = {
        query: vi.fn(async ({ data }: { data: SingleQuery }) => {
            requests.push(data)
            await new Promise((resolve) => setTimeout(resolve, API_DELAY))
            return { data: respond(data) }
        }),
    }
    const store = configureStore({
        reducer: {
            [api.reducerPath]: api.reducer,
            dimensionSelection: dimensionSelectionSlice.reducer,
        },
        preloadedState: {
            dimensionSelection: {
                ...dimensionSelectionSlice.getInitialState(),
                searchTerm,
                filter,
            },
        },
        middleware: (getDefaultMiddleware) =>
            getDefaultMiddleware({
                thunk: { extraArgument: { engine } },
                serializableCheck: false,
            }).concat(api.middleware),
    })
    return { store, requests }
}

export type TestStore = ReturnType<typeof setup>['store']

/* The hook only needs the api and dimensionSelection reducers. */
export const asAppStore = (store: TestStore) =>
    store as unknown as ReturnType<typeof setupStore>

export const settle = () => act(() => vi.advanceTimersByTimeAsync(SETTLE_TIME))

export const getPage = (query: SingleQuery) =>
    (query.params as { page?: number }).page

export const getFilterParam = (query: SingleQuery) =>
    (query.params as { filter?: string[] }).filter

export const ids = (dimensions: DimensionMetadataItem[]) =>
    dimensions.map(({ id }) => id)

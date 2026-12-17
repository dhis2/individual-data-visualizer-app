import type { DimensionListPage } from '@modules/dimension/list-page'
import {
    dimensionSelectionSlice,
    setSearchTerm,
} from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { setupStore } from '@test-utils/setup-store'
import { act } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { FetchedOnceBaseQuery, PagedBaseQuery } from '../query-helpers'
import { useRememberRemoteListEmpty } from '../use-remember-remote-list-empty'
import { createDimension } from './dimension-list-test-setup'

const pagedQuery: PagedBaseQuery = {
    resource: 'analytics/events/query/dimensions',
    params: { paging: true },
}
const fetchedOnceQuery: FetchedOnceBaseQuery = {
    resource: 'trackedEntityTypes',
    id: 'tet-1',
    params: { paging: false },
}
const emptyPage: DimensionListPage = { dimensions: [] }
const fullPage: DimensionListPage = { dimensions: [createDimension('de-1')] }

const renderRemember = ({
    baseQuery,
    searchTerm = '',
}: {
    baseQuery: PagedBaseQuery | FetchedOnceBaseQuery
    searchTerm?: string
}) => {
    const store = setupStore(
        { dimensionSelection: dimensionSelectionSlice.reducer },
        {
            dimensionSelection: {
                ...dimensionSelectionSlice.getInitialState(),
                searchTerm,
            },
        }
    )
    let response: DimensionListPage | undefined
    const { result, rerender } = renderHookWithReduxStoreProvider(() => {
        const { isKnownEmpty, remember } = useRememberRemoteListEmpty({
            baseQuery,
            dimensionTypes: ['DATA_ELEMENT'],
        })
        return { isKnownEmpty, isRemoteListEmpty: remember(response) }
    }, store)
    const respond = (page: DimensionListPage | undefined) => {
        response = page
        rerender()
    }
    return { result, respond, store }
}

describe('useRememberRemoteListEmpty', () => {
    it('is not empty before a response', () => {
        const { result } = renderRemember({ baseQuery: pagedQuery })

        expect(result.current.isRemoteListEmpty).toBe(false)
        expect(result.current.isKnownEmpty).toBe(false)
    })

    it('is empty when an empty response comes in without search or filter', () => {
        const { result, respond } = renderRemember({ baseQuery: pagedQuery })

        respond(emptyPage)

        expect(result.current.isRemoteListEmpty).toBe(true)
        expect(result.current.isKnownEmpty).toBe(true)
    })

    it('is not empty when the response has items', () => {
        const { result, respond } = renderRemember({ baseQuery: pagedQuery })

        respond(fullPage)

        expect(result.current.isRemoteListEmpty).toBe(false)
    })

    it('is not empty when a paged list comes back empty for a search', () => {
        const { result, respond } = renderRemember({
            baseQuery: pagedQuery,
            searchTerm: 'malaria',
        })

        respond(emptyPage)

        expect(result.current.isRemoteListEmpty).toBe(false)
    })

    it('is empty when a list fetched once comes back empty, also during a search', () => {
        const { result, respond } = renderRemember({
            baseQuery: fetchedOnceQuery,
            searchTerm: 'name',
        })

        respond(emptyPage)

        expect(result.current.isRemoteListEmpty).toBe(true)
    })

    it('stays empty once known, without a response, on a later search', () => {
        const { result, respond, store } = renderRemember({
            baseQuery: pagedQuery,
        })
        respond(emptyPage)

        act(() => {
            store.dispatch(setSearchTerm('malaria'))
        })
        respond(undefined)

        expect(result.current.isRemoteListEmpty).toBe(true)
    })
})

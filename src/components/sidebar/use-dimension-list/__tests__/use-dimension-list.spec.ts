import { setFilter, setSearchTerm } from '@store/dimensions-selection-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useDimensionList } from '..'
import {
    asAppStore,
    createDimension,
    ids,
    settle,
    setup,
} from './dimension-list-test-setup'

vi.mock(
    '@components/app-wrapper/cached-data/cached-data-provider',
    async (importOriginal) => {
        const { stubCachedData } = await import('@test-utils/cached-data-stub')
        return {
            ...(await importOriginal<object>()),
            useCurrentUser: () => stubCachedData().currentUser,
        }
    }
)

describe('useDimensionList', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    describe('a list of fixed items only', () => {
        const fixedDimensions = [
            createDimension('ou', 'ORGANISATION_UNIT', 'Org unit'),
            createDimension('pe', 'PERIOD', 'Event date'),
        ]

        it('searches and filters the fixed items straight away, without a request', async () => {
            const { store, requests } = setup({ respond: () => ({}) })
            const { result } = renderHookWithReduxStoreProvider(
                () => useDimensionList({ fixedDimensions }),
                asAppStore(store)
            )

            expect(result.current.isLoading).toBe(false)
            expect(ids(result.current.dimensions)).toEqual(['ou', 'pe'])

            act(() => {
                store.dispatch(setSearchTerm('event'))
            })
            expect(ids(result.current.dimensions)).toEqual(['pe'])

            act(() => {
                store.dispatch(setSearchTerm(''))
                store.dispatch(setFilter('ORGANISATION_UNIT'))
            })
            expect(ids(result.current.dimensions)).toEqual(['ou'])

            await settle()
            expect(requests).toHaveLength(0)
        })

        it('does not fetch without a list key, even with a base query', async () => {
            const { store, requests } = setup({ respond: () => ({}) })
            renderHookWithReduxStoreProvider(
                () =>
                    useDimensionList({
                        fixedDimensions,
                        baseQuery: {
                            resource: 'dimensions',
                            params: { paging: true },
                        },
                    }),
                asAppStore(store)
            )
            await settle()

            expect(requests).toHaveLength(0)
        })
    })
})

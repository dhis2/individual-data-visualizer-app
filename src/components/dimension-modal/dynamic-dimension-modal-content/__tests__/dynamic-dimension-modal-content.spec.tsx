import { DynamicDimensionModalContent } from '@components/dimension-modal/dynamic-dimension-modal-content/dynamic-dimension-modal-content'
import {
    getVisUiConfigItemsByDimension,
    initialState,
} from '@store/vis-ui-config-slice'
import { renderWithAppWrapper } from '@test-utils/app-wrapper'
import { fireEvent, screen, waitFor } from '@testing-library/react'
import type { DimensionMetadataItem } from '@types'
import { beforeAll, describe, expect, it, vi } from 'vitest'

beforeAll(() => {
    // @ts-expect-error jsdom lacks IntersectionObserver, which the Transfer uses
    global.IntersectionObserver = class {
        observe() {}
        unobserve() {}
        disconnect() {}
    }
})

const CATEGORY_ID = 'LFsZ8v5v7rq'
const COMPOUND_ID = `kO3z4Dhc038.${CATEGORY_ID}`

const category: DimensionMetadataItem = {
    id: COMPOUND_ID,
    dimensionId: CATEGORY_ID,
    dimensionType: 'CATEGORY',
    name: 'Implementing Partner',
}

const ALL_ITEMS = [
    { id: 'optAfrica', name: 'African Medical and Research Foundation' },
    { id: 'optCare', name: 'CARE International' },
    { id: 'optPath', name: 'Path' },
    { id: 'optUnicef', name: 'Unicef' },
]

const createItemsResolver = () =>
    vi.fn(async (_type: string, query: { id?: string; params?: unknown }) => {
        if (query.id !== `${CATEGORY_ID}/items`) {
            throw new Error(`Unexpected dimension items request "${query.id}"`)
        }
        const params = query.params as { filter?: string[] } | undefined
        const searchFilter = params?.filter?.find((f) =>
            f.startsWith('identifiable:token:')
        )
        const term = searchFilter?.split(':').pop()?.toLowerCase()
        const items = term
            ? ALL_ITEMS.filter((item) => item.name.toLowerCase().includes(term))
            : ALL_ITEMS
        return {
            items,
            pager: { page: 1, pageCount: 1, pageSize: 50, total: items.length },
        }
    })

const optionNamesIn = (containerDataTest: string) => {
    const container = document.querySelector(
        `[data-test="${containerDataTest}"]`
    )
    if (!container) {
        return []
    }
    return Array.from(
        container.querySelectorAll(
            `[data-test="dynamic-dimension-${COMPOUND_ID}-transfer-option"]`
        )
    ).map((el) => el.textContent)
}

const leftOptionNames = () =>
    optionNamesIn(`dynamic-dimension-${COMPOUND_ID}-transfer-sourceoptions`)
const rightOptionNames = () =>
    optionNamesIn(`dynamic-dimension-${COMPOUND_ID}-transfer-pickedoptions`)

const doubleClick = (name: string) => {
    // the Transfer emulates a double-click via two rapid single clicks
    const option = screen.getByText(name)
    fireEvent.click(option)
    fireEvent.click(option)
}

const search = (term: string) => {
    const input = document.querySelector(
        `[data-test="dynamic-dimension-${COMPOUND_ID}-left-header-filter-input-field"] input`
    ) as HTMLInputElement
    fireEvent.change(input, { target: { value: term } })
}

const renderWithSelection = (selectedIds: string[]) =>
    renderWithAppWrapper(
        <DynamicDimensionModalContent dimension={category} />,
        {
            queryData: { dimensions: createItemsResolver() },
            metadata: Object.fromEntries(
                ALL_ITEMS.filter((item) => selectedIds.includes(item.id)).map(
                    (item) => [item.id, item]
                )
            ),
            partialStore: {
                preloadedState: {
                    visUiConfig: {
                        ...initialState,
                        itemsByDimension: { [COMPOUND_ID]: selectedIds },
                    },
                },
            },
        }
    )

describe('DynamicDimensionModalContent', () => {
    it('lists the items of a stage dimension, fetched by its plain id', async () => {
        await renderWithSelection(['optAfrica', 'optCare'])

        await waitFor(() =>
            expect(leftOptionNames()).toEqual(['Path', 'Unicef'])
        )
        expect(rightOptionNames()).toEqual([
            'African Medical and Research Foundation',
            'CARE International',
        ])
    })

    it('keeps the other selected items when one is removed', async () => {
        const { store } = await renderWithSelection([
            'optAfrica',
            'optCare',
            'optPath',
        ])

        await waitFor(() => expect(leftOptionNames()).toEqual(['Unicef']))

        doubleClick('CARE International')

        expect(
            getVisUiConfigItemsByDimension(store.getState(), COMPOUND_ID)
        ).toEqual(['optAfrica', 'optPath'])
    })

    it('keeps the items selected earlier when adding one from a search', async () => {
        const { store } = await renderWithSelection(['optAfrica'])

        await waitFor(() => expect(leftOptionNames()).toHaveLength(3))

        search('unicef')
        await new Promise((resolve) => setTimeout(resolve, 700))
        await waitFor(() => expect(leftOptionNames()).toEqual(['Unicef']))

        doubleClick('Unicef')

        expect(
            getVisUiConfigItemsByDimension(store.getState(), COMPOUND_ID)
        ).toEqual(['optAfrica', 'optUnicef'])
        expect(rightOptionNames()).toEqual([
            'African Medical and Research Foundation',
            'Unicef',
        ])
    })
})

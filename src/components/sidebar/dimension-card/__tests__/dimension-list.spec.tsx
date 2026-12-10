import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import {
    initialState as dimensionSelectionInitialState,
    dimensionSelectionSlice,
    toggleDimensionCardIsCollapsed,
} from '@store/dimensions-selection-slice'
import {
    initialState as visUiConfigInitialState,
    visUiConfigSlice,
} from '@store/vis-ui-config-slice'
import { renderWithAppWrapper } from '@test-utils/app-wrapper'
import { act, fireEvent, screen } from '@testing-library/react'
import type {
    DimensionCardKey,
    DimensionMetadataItem,
    VisualizationType,
} from '@types'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { DimensionList } from '../dimension-list'

vi.mock('@components/sidebar/dimension-item', () => ({
    DraggableDimensionItem: () => null,
}))

const match: DimensionMetadataItem = {
    id: 'stage1.weight',
    dimensionId: 'weight',
    name: 'Weight',
    dimensionType: 'DATA_ELEMENT',
}

const listResult: UseDimensionListResult = {
    dimensions: [],
    isLoading: false,
    isFetchingMore: false,
    hasMore: false,
    hasNoData: false,
    loadMore: vi.fn(),
    isDisabledByFilter: false,
    isSettled: true,
    resolvedSearchTerm: '',
    resolvedFilter: null,
}

type Search = Pick<UseDimensionListResult, 'dimensions'> &
    Partial<
        Pick<
            UseDimensionListResult,
            'resolvedSearchTerm' | 'resolvedFilter' | 'isSettled'
        >
    >

const TestList = ({
    cardKey,
    subsectionKey,
    initialSearch,
}: {
    cardKey: DimensionCardKey
    subsectionKey?: string
    initialSearch: Search
}) => {
    const [search, setSearch] = useState(initialSearch)
    return (
        <>
            <DimensionList
                {...listResult}
                {...search}
                dimensionCardKey={cardKey}
                dimensionSubsectionKey={subsectionKey}
            />
            <button
                onClick={() =>
                    setSearch({
                        dimensions: [match],
                        resolvedSearchTerm: 'wei',
                    })
                }
            >
                next search
            </button>
        </>
    )
}

const renderList = ({
    cardKey,
    subsectionKey,
    search,
    visualizationType = 'LINE_LIST',
}: {
    cardKey: DimensionCardKey
    subsectionKey?: string
    search: Search
    visualizationType?: VisualizationType
}) =>
    renderWithAppWrapper(
        <TestList
            cardKey={cardKey}
            subsectionKey={subsectionKey}
            initialSearch={search}
        />,
        {
            metadata: {
                progA: {
                    id: 'progA',
                    name: 'Tracker A',
                    programType: 'WITH_REGISTRATION',
                    trackedEntityType: { id: 'tetA', name: 'Person' },
                },
            },
            partialStore: {
                reducer: {
                    dimensionSelection: dimensionSelectionSlice.reducer,
                    visUiConfig: visUiConfigSlice.reducer,
                },
                preloadedState: {
                    dimensionSelection: {
                        ...dimensionSelectionInitialState,
                        dataSourceId: 'progA',
                        dimensionCardCollapsedStates: { [cardKey]: true },
                        dimensionSubsectionCollapsedStates: subsectionKey
                            ? { [subsectionKey]: true }
                            : {},
                    },
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        visualizationType,
                    },
                },
            },
        }
    )

describe('DimensionList', () => {
    it('opens its collapsed card when a search has matches', async () => {
        const { store } = await renderList({
            cardKey: 'enrollment',
            search: { dimensions: [match], resolvedSearchTerm: 'we' },
        })
        expect(
            store.getState().dimensionSelection.dimensionCardCollapsedStates
        ).toEqual({ enrollment: false })
    })

    it('opens its collapsed subsection together with the card', async () => {
        const { store } = await renderList({
            cardKey: 'event-with-registration',
            subsectionKey: 'stage1',
            search: { dimensions: [match], resolvedSearchTerm: 'we' },
        })
        const {
            dimensionCardCollapsedStates,
            dimensionSubsectionCollapsedStates,
        } = store.getState().dimensionSelection
        expect(dimensionCardCollapsedStates).toEqual({
            'event-with-registration': false,
        })
        expect(dimensionSubsectionCollapsedStates).toEqual({})
    })

    it('leaves its card collapsed when the search has no matches', async () => {
        const { store } = await renderList({
            cardKey: 'enrollment',
            search: { dimensions: [], resolvedSearchTerm: 'we' },
        })
        expect(
            store.getState().dimensionSelection.dimensionCardCollapsedStates
        ).toEqual({ enrollment: true })
    })

    it('opens its collapsed card when a filter has matches', async () => {
        const { store } = await renderList({
            cardKey: 'enrollment',
            search: { dimensions: [match], resolvedFilter: 'DATA_ELEMENT' },
        })
        expect(
            store.getState().dimensionSelection.dimensionCardCollapsedStates
        ).toEqual({ enrollment: false })
    })

    it('leaves its card collapsed while it waits for the results of a search', async () => {
        const { store } = await renderList({
            cardKey: 'enrollment',
            search: {
                dimensions: [match],
                resolvedSearchTerm: 'we',
                isSettled: false,
            },
        })
        expect(
            store.getState().dimensionSelection.dimensionCardCollapsedStates
        ).toEqual({ enrollment: true })
    })

    it('reports which search its results are for, for its card', async () => {
        const { store } = await renderList({
            cardKey: 'event-with-registration',
            subsectionKey: 'stage1',
            search: { dimensions: [match], resolvedSearchTerm: 'we' },
        })
        expect(
            store.getState().dimensionSelection.dimensionListResults
        ).toEqual({
            'event-with-registration': {
                stage1: { searchTerm: 'we', filter: null, hasResults: true },
            },
        })
    })

    it('reports no results while it waits for its first response', async () => {
        const { store } = await renderList({
            cardKey: 'enrollment',
            search: { dimensions: [], isSettled: false },
        })
        expect(
            store.getState().dimensionSelection.dimensionListResults
        ).toEqual({ enrollment: { enrollment: null } })
    })

    it('opens its card again on the next search with matches', async () => {
        const { store } = await renderList({
            cardKey: 'enrollment',
            search: { dimensions: [match], resolvedSearchTerm: 'we' },
        })
        act(() => {
            store.dispatch(toggleDimensionCardIsCollapsed('enrollment'))
        })
        fireEvent.click(screen.getByText('next search'))
        expect(
            store.getState().dimensionSelection.dimensionCardCollapsedStates
        ).toEqual({ enrollment: false })
    })
})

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
import type { DimensionCardKey, DimensionMetadataItem } from '@types'
import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DimensionList } from '../dimension-list'

vi.mock('@components/sidebar/dimension-item', () => ({
    DraggableDimensionItem: ({
        dimension,
        disabled,
    }: {
        dimension: DimensionMetadataItem
        disabled?: boolean
    }) => <button disabled={disabled}>{dimension.name}</button>,
}))

const match: DimensionMetadataItem = {
    id: 'stage1.weight',
    dimensionId: 'weight',
    name: 'Weight',
    dimensionType: 'DATA_ELEMENT',
}

const TOOLTIP_OPEN_DELAY = 200

const listResult: UseDimensionListResult = {
    dimensions: [],
    isLoading: false,
    isFetchingMore: false,
    hasMore: false,
    hasNoData: false,
    loadMore: vi.fn(),
    isDisabledByFilter: false,
    resolvedSearchTerm: '',
}

type Search = Pick<UseDimensionListResult, 'dimensions' | 'resolvedSearchTerm'>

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
}: {
    cardKey: DimensionCardKey
    subsectionKey?: string
    search: Search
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
                    visUiConfig: visUiConfigInitialState,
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

    it.each([
        {
            hasNoData: true,
            isDisabledByFilter: false,
            message: 'No data found',
        },
        { hasNoData: false, isDisabledByFilter: false, message: 'No results' },
        { hasNoData: true, isDisabledByFilter: true, message: 'No results' },
    ])(
        'shows "$message" for an empty list with hasNoData $hasNoData and isDisabledByFilter $isDisabledByFilter',
        async ({ hasNoData, isDisabledByFilter, message }) => {
            await renderWithAppWrapper(
                <DimensionList
                    {...listResult}
                    hasNoData={hasNoData}
                    isDisabledByFilter={isDisabledByFilter}
                    dimensionCardKey="enrollment"
                />
            )
            expect(screen.getByText(message)).toBeInTheDocument()
        }
    )

    it('disables its items when it has a disabled message', async () => {
        await renderWithAppWrapper(
            <DimensionList
                {...listResult}
                dimensions={[match]}
                dimensionCardKey="enrollment"
                disabledMessage="Cannot be used"
            />
        )
        expect(screen.getByRole('button', { name: 'Weight' })).toBeDisabled()
    })

    describe('disabled message tooltip', () => {
        afterEach(() => {
            vi.useRealTimers()
        })

        const hoverListWith = async (dimensions: DimensionMetadataItem[]) => {
            await renderWithAppWrapper(
                <DimensionList
                    {...listResult}
                    dimensions={dimensions}
                    dimensionCardKey="enrollment"
                    disabledMessage="Cannot be used"
                />
            )
            vi.useFakeTimers()
            fireEvent.mouseOver(screen.getByTestId('dimension-list'))
            act(() => {
                vi.advanceTimersByTime(TOOLTIP_OPEN_DELAY)
            })
        }

        it('shows when a list with items is hovered', async () => {
            await hoverListWith([match])
            expect(screen.getByText('Cannot be used')).toBeInTheDocument()
        })

        it('does not show when an empty list is hovered', async () => {
            await hoverListWith([])
            expect(screen.queryByText('Cannot be used')).not.toBeInTheDocument()
        })
    })

    it('leaves its items enabled without a disabled message', async () => {
        await renderWithAppWrapper(
            <DimensionList
                {...listResult}
                dimensions={[match]}
                dimensionCardKey="enrollment"
            />
        )
        expect(screen.getByRole('button', { name: 'Weight' })).toBeEnabled()
    })
})

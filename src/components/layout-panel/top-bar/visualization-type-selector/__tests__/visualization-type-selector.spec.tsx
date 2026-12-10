import {
    getVisUiConfigLayout,
    getVisUiConfigVisualizationType,
    setVisUiConfigItemsByDimension,
    setVisUiConfigLayout,
} from '@store/vis-ui-config-slice'
import { renderWithAppWrapper } from '@test-utils/app-wrapper'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect } from 'vitest'
import { VisualizationTypeSelector } from '../visualization-type-selector'

const openDropdown = async (user: ReturnType<typeof userEvent.setup>) => {
    await user.click(screen.getByTestId('visualization-type-selector-button'))
}

const switchToPivotTable = async (user: ReturnType<typeof userEvent.setup>) => {
    await openDropdown(user)
    await user.click(
        within(
            screen.getByTestId('visualization-type-selector-list')
        ).getByText('Pivot table')
    )
}

const getChipTexts = (container: HTMLElement) =>
    within(container)
        .getAllByTestId('static-dimension-chip')
        .map((chip) => chip.textContent)

const stage = {
    id: 's1',
    name: 'Stage 1',
    repeatable: false,
    hideDueDate: false,
    program: { id: 'p1' },
}

const program = {
    id: 'p1',
    name: 'Program 1',
    programType: 'WITHOUT_REGISTRATION',
    programStages: [stage],
}

const eventDate = {
    id: 's1.eventDate',
    name: 'Event date',
    dimensionId: 'eventDate',
    dimensionType: 'PERIOD' as const,
    programId: 'p1',
    programStageId: 's1',
}

const eventOu = {
    id: 's1.ou',
    name: 'Event org. unit',
    dimensionId: 'ou',
    dimensionType: 'ORGANISATION_UNIT' as const,
    programId: 'p1',
    programStageId: 's1',
}

const numericDataElement = {
    id: 'numericDe',
    name: 'Numeric DE',
    dimensionId: 'numericDe',
    dimensionType: 'DATA_ELEMENT' as const,
    valueType: 'NUMBER' as const,
}

const programIndicator = {
    id: 'pi',
    name: 'My PI',
    dimensionId: 'pi',
    dimensionType: 'PROGRAM_INDICATOR' as const,
}

const createdBy = {
    id: 'createdBy',
    name: 'Created by',
    dimensionId: 'createdBy',
    dimensionType: 'USER' as const,
}

const lastUpdatedBy = {
    id: 'lastUpdatedBy',
    name: 'Last updated by',
    dimensionId: 'lastUpdatedBy',
    dimensionType: 'USER' as const,
}

describe('VisualizationTypeSelector', () => {
    it('renders the Line list item by default', async () => {
        await renderWithAppWrapper(<VisualizationTypeSelector />)

        expect(screen.getByText('Line list')).toBeInTheDocument()
    })

    it('opens the dropdown on click', async () => {
        const user = userEvent.setup()

        await renderWithAppWrapper(<VisualizationTypeSelector />)

        await openDropdown(user)

        const list = screen.getByTestId('visualization-type-selector-list')
        expect(list).toBeInTheDocument()
        expect(within(list).getByText('Line list')).toBeInTheDocument()
        expect(within(list).getByText('Pivot table')).toBeInTheDocument()
        expect(within(list).getByText('Column')).toBeInTheDocument()
        expect(within(list).getByText('Bar')).toBeInTheDocument()
        expect(within(list).getByText('Line')).toBeInTheDocument()
        expect(within(list).getByText('Area')).toBeInTheDocument()
    })

    it('changes vis type directly when nothing is discarded', async () => {
        const user = userEvent.setup()

        const { store } = await renderWithAppWrapper(
            <VisualizationTypeSelector />,
            {
                metadata: { numericDe: numericDataElement },
            }
        )

        act(() => {
            store.dispatch(
                setVisUiConfigLayout({
                    columns: ['numericDe'],
                    rows: [],
                    filters: [],
                })
            )
        })

        await openDropdown(user)
        await user.click(
            within(
                screen.getByTestId('visualization-type-selector-list')
            ).getByText('Pivot table')
        )

        expect(
            screen.queryByTestId('conversion-confirmation-panel')
        ).not.toBeInTheDocument()
        expect(getVisUiConfigVisualizationType(store.getState())).toBe(
            'PIVOT_TABLE'
        )
        expect(getVisUiConfigLayout(store.getState())).toEqual({
            columns: [],
            rows: [],
            filters: ['numericDe'],
        })
    })

    it('lists every discarded dimension, filters first', async () => {
        const user = userEvent.setup()

        const { store } = await renderWithAppWrapper(
            <VisualizationTypeSelector />,
            {
                metadata: {
                    numericDe: numericDataElement,
                    pi: programIndicator,
                    createdBy,
                    lastUpdatedBy,
                },
            }
        )

        act(() => {
            store.dispatch(
                setVisUiConfigLayout({
                    columns: ['createdBy', 'pi', 'numericDe'],
                    rows: [],
                    filters: ['lastUpdatedBy'],
                })
            )
        })

        await switchToPivotTable(user)

        const panel = screen.getByTestId('conversion-confirmation-panel')
        expect(
            within(panel).getByText(
                '3 dimensions not supported in pivot tables will be removed'
            )
        ).toBeInTheDocument()
        expect(getChipTexts(panel)).toEqual([
            'Last updated by',
            'Created by',
            'My PI',
        ])

        await user.click(within(panel).getByText('Convert'))

        expect(getVisUiConfigLayout(store.getState())).toEqual({
            columns: [],
            rows: [],
            filters: ['numericDe'],
        })
    })

    describe('confirming a conversion', () => {
        const renderWithDiscardedDimension = async () => {
            const { store } = await renderWithAppWrapper(
                <VisualizationTypeSelector />,
                {
                    metadata: {
                        numericDe: numericDataElement,
                        pi: programIndicator,
                    },
                }
            )
            act(() => {
                store.dispatch(
                    setVisUiConfigLayout({
                        columns: ['pi', 'numericDe'],
                        rows: [],
                        filters: [],
                    })
                )
            })
            return { store }
        }

        it('replaces the type list with the confirmation and applies on Convert', async () => {
            const user = userEvent.setup()
            const { store } = await renderWithDiscardedDimension()

            await switchToPivotTable(user)

            const list = screen.getByTestId('visualization-type-selector-list')
            const panel = within(list).getByTestId(
                'conversion-confirmation-panel'
            )
            expect(getChipTexts(panel)).toEqual(['My PI'])
            await waitFor(() =>
                expect(
                    within(list).queryByText('Line list')
                ).not.toBeInTheDocument()
            )
            expect(getVisUiConfigVisualizationType(store.getState())).toBe(
                'LINE_LIST'
            )

            await user.click(within(panel).getByText('Convert'))

            expect(
                screen.queryByTestId('visualization-type-selector-list')
            ).not.toBeInTheDocument()
            expect(getVisUiConfigVisualizationType(store.getState())).toBe(
                'PIVOT_TABLE'
            )
            expect(getVisUiConfigLayout(store.getState())).toEqual({
                columns: [],
                rows: [],
                filters: ['numericDe'],
            })
        })

        it('goes back to the type list on Cancel', async () => {
            const user = userEvent.setup()
            const { store } = await renderWithDiscardedDimension()

            await switchToPivotTable(user)
            await user.click(
                within(
                    screen.getByTestId('conversion-confirmation-panel')
                ).getByText('Cancel')
            )

            const list = screen.getByTestId('visualization-type-selector-list')
            await waitFor(() =>
                expect(
                    within(list).queryByTestId('conversion-confirmation-panel')
                ).not.toBeInTheDocument()
            )
            expect(within(list).getByText('Pivot table')).toBeInTheDocument()
            expect(getVisUiConfigVisualizationType(store.getState())).toBe(
                'LINE_LIST'
            )
            expect(getVisUiConfigLayout(store.getState())).toEqual({
                columns: ['pi', 'numericDe'],
                rows: [],
                filters: [],
            })
        })

        it('converts the layout as it is when Convert is clicked', async () => {
            const user = userEvent.setup()
            const { store } = await renderWithDiscardedDimension()

            await switchToPivotTable(user)
            act(() => {
                store.dispatch(
                    setVisUiConfigLayout({
                        columns: ['pi'],
                        rows: [],
                        filters: [],
                    })
                )
            })
            await user.click(
                within(
                    screen.getByTestId('conversion-confirmation-panel')
                ).getByText('Convert')
            )

            expect(getVisUiConfigLayout(store.getState())).toEqual({
                columns: [],
                rows: [],
                filters: [],
            })
        })

        it('cancels the confirmation on Escape', async () => {
            const user = userEvent.setup()
            const { store } = await renderWithDiscardedDimension()

            await switchToPivotTable(user)
            await user.keyboard('{Escape}')

            const list = screen.getByTestId('visualization-type-selector-list')
            await waitFor(() =>
                expect(
                    within(list).queryByTestId('conversion-confirmation-panel')
                ).not.toBeInTheDocument()
            )
            expect(getVisUiConfigVisualizationType(store.getState())).toBe(
                'LINE_LIST'
            )
        })

        it('moves focus to the confirmation, and back to the chosen type on Cancel', async () => {
            const user = userEvent.setup()
            await renderWithDiscardedDimension()

            await switchToPivotTable(user)

            const panel = screen.getByTestId('conversion-confirmation-panel')
            expect(panel).toHaveFocus()

            await user.click(within(panel).getByText('Cancel'))

            expect(
                within(
                    screen.getByTestId('visualization-type-selector-list')
                ).getByRole('button', { name: 'Pivot table' })
            ).toHaveFocus()
        })

        it('moves focus to the selector button after converting', async () => {
            const user = userEvent.setup()
            await renderWithDiscardedDimension()

            await switchToPivotTable(user)
            await user.click(
                within(
                    screen.getByTestId('conversion-confirmation-panel')
                ).getByText('Convert')
            )

            expect(
                screen.getByTestId('visualization-type-selector-button')
            ).toHaveFocus()
        })

        it('closes the list straight away when nothing needs confirming', async () => {
            const user = userEvent.setup()
            const { store } = await renderWithAppWrapper(
                <VisualizationTypeSelector />,
                { metadata: { numericDe: numericDataElement } }
            )
            act(() => {
                store.dispatch(
                    setVisUiConfigLayout({
                        columns: ['numericDe'],
                        rows: [],
                        filters: [],
                    })
                )
            })

            await switchToPivotTable(user)

            expect(
                screen.queryByTestId('visualization-type-selector-list')
            ).not.toBeInTheDocument()
            expect(getVisUiConfigVisualizationType(store.getState())).toBe(
                'PIVOT_TABLE'
            )
        })
    })

    describe('empty period and org unit dimensions', () => {
        const render = async (
            layout: { columns: string[]; rows?: string[] },
            itemsByDimension: Record<string, string[]>
        ) => {
            const { store } = await renderWithAppWrapper(
                <VisualizationTypeSelector />,
                {
                    metadata: {
                        p1: program,
                        s1: stage,
                        's1.eventDate': eventDate,
                        's1.ou': eventOu,
                        pi: programIndicator,
                    },
                }
            )
            act(() => {
                store.dispatch(
                    setVisUiConfigLayout({ rows: [], filters: [], ...layout })
                )
                for (const [dimensionId, itemIds] of Object.entries(
                    itemsByDimension
                )) {
                    store.dispatch(
                        setVisUiConfigItemsByDimension({ dimensionId, itemIds })
                    )
                }
            })
            return { store }
        }

        it('fills empty period and org unit dimensions with defaults on confirm', async () => {
            const user = userEvent.setup()
            const { store } = await render(
                { columns: ['s1.ou', 's1.eventDate'] },
                { 's1.ou': [] }
            )

            await switchToPivotTable(user)

            const panel = screen.getByTestId('conversion-confirmation-panel')
            expect(
                within(panel).getByText(
                    '2 dimensions with a missing required selection will use a default'
                )
            ).toBeInTheDocument()
            expect(getChipTexts(panel)).toEqual([
                'Event org. unit: User organisation unit',
                'Event date: Last 12 months',
            ])
            expect(
                within(panel).queryByTestId('conversion-discarded-dimensions')
            ).not.toBeInTheDocument()

            await user.click(within(panel).getByText('Convert'))

            const { visUiConfig } = store.getState()
            expect(visUiConfig.visualizationType).toBe('PIVOT_TABLE')
            expect(visUiConfig.layout).toEqual({
                columns: ['s1.ou'],
                rows: ['s1.eventDate'],
                filters: [],
            })
            expect(visUiConfig.itemsByDimension['s1.ou']).toEqual([
                'USER_ORGUNIT',
            ])
            expect(visUiConfig.itemsByDimension['s1.eventDate']).toEqual([
                'LAST_12_MONTHS',
            ])
        })

        it('fills only the empty dimension', async () => {
            const user = userEvent.setup()
            const { store } = await render(
                { columns: ['s1.ou', 's1.eventDate'] },
                { 's1.ou': ['abc'] }
            )

            await switchToPivotTable(user)

            const panel = screen.getByTestId('conversion-confirmation-panel')
            expect(
                within(panel).getByText(
                    '1 dimension with a missing required selection will use a default'
                )
            ).toBeInTheDocument()
            expect(getChipTexts(panel)).toEqual(['Event date: Last 12 months'])

            await user.click(within(panel).getByText('Convert'))

            const { itemsByDimension } = store.getState().visUiConfig
            expect(itemsByDimension['s1.ou']).toEqual(['abc'])
            expect(itemsByDimension['s1.eventDate']).toEqual(['LAST_12_MONTHS'])
        })

        it('lists the discarded dimensions before the defaulted ones', async () => {
            const user = userEvent.setup()
            const { store } = await render(
                { columns: ['pi', 's1.eventDate'] },
                {}
            )

            await switchToPivotTable(user)

            const panel = screen.getByTestId('conversion-confirmation-panel')
            expect(getChipTexts(panel)).toEqual([
                'My PI',
                'Event date: Last 12 months',
            ])

            await user.click(within(panel).getByText('Convert'))

            const { visUiConfig } = store.getState()
            expect(visUiConfig.layout).toEqual({
                columns: [],
                rows: ['s1.eventDate'],
                filters: [],
            })
            expect(visUiConfig.itemsByDimension['s1.eventDate']).toEqual([
                'LAST_12_MONTHS',
            ])
        })

        it('leaves items unchanged when cancelled with empty dimensions', async () => {
            const user = userEvent.setup()
            const { store } = await render({ columns: ['s1.eventDate'] }, {})

            await switchToPivotTable(user)

            const panel = screen.getByTestId('conversion-confirmation-panel')
            await user.click(within(panel).getByText('Cancel'))

            const { visUiConfig } = store.getState()
            expect(visUiConfig.visualizationType).toBe('LINE_LIST')
            expect(visUiConfig.itemsByDimension).not.toHaveProperty([
                's1.eventDate',
            ])
        })
    })
})

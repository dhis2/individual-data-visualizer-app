import { MockMetadataProvider } from '@components/app-wrapper/metadata-provider/metadata-provider'
import {
    orderRowItemsByResponseRows,
    PivotTablePlugin,
} from '@components/plugin-wrapper/pivot-table-plugin'
import { render, screen } from '@testing-library/react'
import type { CurrentVisualization } from '@types'
import { describe, expect, it, vi } from 'vitest'

/* The engine renders the filter row and fixes the headers itself, so the only
 * thing this app controls is the props. Stubbing the table keeps the
 * assertions on those. */
vi.mock('@dhis2/analytics', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    PivotTable: ({
        filterText,
        visualization,
    }: {
        filterText?: string
        visualization: CurrentVisualization
    }) => (
        <div
            data-test="pivot-table"
            data-filter-text={filterText}
            data-fix-column-headers={visualization.fixColumnHeaders}
            data-fix-row-headers={visualization.fixRowHeaders}
            data-filter-dimensions={visualization.filters
                .map(({ dimension }) => dimension)
                .join(',')}
        />
    ),
}))

vi.mock(
    '@components/app-wrapper/cached-data/app-cached-data-provider',
    async (importOriginal) => ({
        ...(await importOriginal<object>()),
        useAppCachedData: (
            await import('@test-utils/cached-data-stub')
        ).stubAppCachedData(),
    })
)

vi.mock(
    '@components/plugin-wrapper/hooks/use-pivot-table-analytics-data',
    () => ({
        usePivotTableAnalyticsData: () => [
            vi.fn(),
            {
                isFetching: false,
                data: { headers: [], rows: [], metaData: {} },
            },
        ],
    })
)

const visualization = {
    type: 'PIVOT_TABLE',
    outputType: 'EVENT',
    columns: [],
    rows: [],
    filters: [],
} as unknown as CurrentVisualization

describe('PivotTablePlugin', () => {
    it('hands the filter text to the pivot table', () => {
        render(
            <MockMetadataProvider>
                <PivotTablePlugin
                    displayProperty="name"
                    visualization={visualization}
                    isInDashboard={false}
                    isInModal={false}
                    onResponseReceived={vi.fn()}
                    filterText="Gender: Female"
                />
            </MockMetadataProvider>
        )

        expect(screen.getByTestId('pivot-table')).toHaveAttribute(
            'data-filter-text',
            'Gender: Female'
        )
    })

    it('hands the fixed header options to the pivot table', () => {
        render(
            <MockMetadataProvider>
                <PivotTablePlugin
                    displayProperty="name"
                    visualization={{
                        ...visualization,
                        fixColumnHeaders: true,
                        fixRowHeaders: false,
                    }}
                    isInDashboard={false}
                    isInModal={false}
                    onResponseReceived={vi.fn()}
                />
            </MockMetadataProvider>
        )

        const pivotTable = screen.getByTestId('pivot-table')
        expect(pivotTable).toHaveAttribute('data-fix-column-headers', 'true')
        expect(pivotTable).toHaveAttribute('data-fix-row-headers', 'false')
    })

    it('passes no filter text when there is none', () => {
        render(
            <MockMetadataProvider>
                <PivotTablePlugin
                    displayProperty="name"
                    visualization={visualization}
                    isInDashboard={false}
                    isInModal={false}
                    onResponseReceived={vi.fn()}
                />
            </MockMetadataProvider>
        )

        expect(screen.getByTestId('pivot-table')).not.toHaveAttribute(
            'data-filter-text'
        )
    })

    it('hands only the filters with a selection to the pivot table', () => {
        render(
            <MockMetadataProvider>
                <PivotTablePlugin
                    displayProperty="name"
                    visualization={{
                        ...visualization,
                        filters: [
                            { dimension: 'pe', items: [{ id: 'THIS_YEAR' }] },
                            { dimension: 'programStatus', items: [] },
                        ],
                    }}
                    isInDashboard={false}
                    isInModal={false}
                    onResponseReceived={vi.fn()}
                />
            </MockMetadataProvider>
        )

        expect(screen.getByTestId('pivot-table')).toHaveAttribute(
            'data-filter-dimensions',
            'pe'
        )
    })

    it('hands no filters to the pivot table when none has a selection', () => {
        render(
            <MockMetadataProvider>
                <PivotTablePlugin
                    displayProperty="name"
                    visualization={{
                        ...visualization,
                        filters: [{ dimension: 'programStatus', items: [] }],
                    }}
                    isInDashboard={false}
                    isInModal={false}
                    onResponseReceived={vi.fn()}
                />
            </MockMetadataProvider>
        )

        expect(screen.getByTestId('pivot-table')).toHaveAttribute(
            'data-filter-dimensions',
            ''
        )
    })
})

const DIAGNOSIS = 'Zj7UnCAulEk.K6uUAvq500H'

const getData = ({
    rows,
    dimensions,
}: {
    rows: Array<Array<string>>
    dimensions: Record<string, Array<string>>
}) => ({
    headers: [{ name: DIAGNOSIS }, { name: 'pe' }, { name: 'value' }],
    rows,
    metaData: { dimensions },
})

describe('orderRowItemsByResponseRows', () => {
    it('orders the row items as they first appear in the response rows', () => {
        const data = getData({
            rows: [
                ['optB54', '202512', '50'],
                ['optJ98', '202512', '37'],
                ['optB54', '202511', '20'],
                ['optA01', '202511', '10'],
            ],
            dimensions: {
                [DIAGNOSIS]: ['optA01', 'optB54', 'optJ98'],
                pe: ['202511', '202512'],
            },
        })

        const result = orderRowItemsByResponseRows(data, [DIAGNOSIS])

        expect(result.metaData.dimensions[DIAGNOSIS]).toEqual([
            'optB54',
            'optJ98',
            'optA01',
        ])
    })

    it('puts the items without data after those with data, in their original order', () => {
        const data = getData({
            rows: [['optJ98', '202512', '37']],
            dimensions: {
                [DIAGNOSIS]: ['optA01', 'optB54', 'optJ98', 'optZ99'],
            },
        })

        const result = orderRowItemsByResponseRows(data, [DIAGNOSIS])

        expect(result.metaData.dimensions[DIAGNOSIS]).toEqual([
            'optJ98',
            'optA01',
            'optB54',
            'optZ99',
        ])
    })

    it('leaves the dimensions that are not rows in their order', () => {
        const data = getData({
            rows: [
                ['optB54', '202512', '50'],
                ['optA01', '202511', '10'],
            ],
            dimensions: {
                [DIAGNOSIS]: ['optA01', 'optB54'],
                pe: ['202511', '202512'],
            },
        })

        const result = orderRowItemsByResponseRows(data, [DIAGNOSIS])

        expect(result.metaData.dimensions.pe).toEqual(['202511', '202512'])
    })

    it('ignores a row value that is not an item of the dimension', () => {
        const data = getData({
            rows: [
                ['', '202512', '50'],
                ['optB54', '202512', '30'],
            ],
            dimensions: { [DIAGNOSIS]: ['optA01', 'optB54'] },
        })

        const result = orderRowItemsByResponseRows(data, [DIAGNOSIS])

        expect(result.metaData.dimensions[DIAGNOSIS]).toEqual([
            'optB54',
            'optA01',
        ])
    })

    it('leaves the data unchanged for a row dimension missing from the response', () => {
        const data = getData({
            rows: [['optB54', '202512', '50']],
            dimensions: { [DIAGNOSIS]: ['optA01', 'optB54'] },
        })

        const result = orderRowItemsByResponseRows(data, ['missing'])

        expect(result).toEqual(data)
    })
})

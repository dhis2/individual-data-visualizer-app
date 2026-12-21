import { PivotTable } from '@dhis2/analytics'
import {
    getAnalyticsRequestHeaderName,
    transformVisualizationForAnalyticsRequest,
} from '@modules/analytics-request'
import { isActiveFilterDimensionRecord } from '@modules/dimension/active-filter'
import { logger } from '@modules/logger'
import type { CurrentUser, CurrentVisualization, DimensionArray } from '@types'
import { type FC, useEffect, useMemo } from 'react'
import { usePivotTableAnalyticsData } from './hooks/use-pivot-table-analytics-data'

type PivotTableResponseData = {
    headers: Array<{ name: string }>
    rows: Array<Array<string>>
    metaData: { dimensions: Record<string, Array<string>> }
}

/* With a sort order, analytics returns the rows sorted by value, but the pivot
 * table engine lays out the items of a row dimension in the order of
 * `metaData.dimensions`, such as the option set order. Each row dimension's
 * items are put in the order they first appear in the response rows, followed
 * by the items without data. */
export const orderRowItemsByResponseRows = <T extends PivotTableResponseData>(
    data: T,
    rowDimensionIds: Array<string>
): T => {
    const dimensions = { ...data.metaData.dimensions }

    rowDimensionIds.forEach((dimensionId) => {
        const headerIndex = data.headers.findIndex(
            ({ name }) => name === dimensionId
        )
        const itemIds = dimensions[dimensionId]

        if (headerIndex === -1 || !itemIds) {
            return
        }

        const itemIdSet = new Set(itemIds)
        const itemIdsWithData = new Set(
            data.rows
                .map((row) => row[headerIndex])
                .filter((itemId) => itemIdSet.has(itemId))
        )

        dimensions[dimensionId] = [
            ...itemIdsWithData,
            ...itemIds.filter((itemId) => !itemIdsWithData.has(itemId)),
        ]
    })

    return { ...data, metaData: { ...data.metaData, dimensions } }
}

const formatVisualizationForPivotTableEngine = (
    visualization: CurrentVisualization
): CurrentVisualization => {
    const formatDimensions = (dimensions: DimensionArray): DimensionArray =>
        dimensions.map((dim) => ({
            ...dim,
            dimension: getAnalyticsRequestHeaderName({
                dimensionId: dim.dimension,
                programId: dim.program?.id,
                programStageId: dim.programStage?.id,
                visualization,
            }),
        }))

    return {
        ...visualization,
        columns: formatDimensions(visualization.columns),
        rows: formatDimensions(visualization.rows),
        /* The engine shows a filter row whenever there are filters, so it gets
         * only those that are sent to analytics. */
        filters: formatDimensions(
            visualization.filters.filter(isActiveFilterDimensionRecord)
        ),
    }
}

type PivotTablePluginProps = {
    displayProperty: CurrentUser['settings']['displayProperty']
    visualization: CurrentVisualization
    relativePeriodDate?: string
    isInDashboard: boolean
    isInModal: boolean
    onResponseReceived: () => void
    filterText?: string
}

export const PivotTablePlugin: FC<PivotTablePluginProps> = ({
    displayProperty,
    visualization,
    relativePeriodDate,
    onResponseReceived,
    filterText,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    isInDashboard,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    isInModal,
}) => {
    // the dimension ids need to be formatted to match the ones returned in the analytics metaData, otherwise the PT engine fails to lookup the metadata
    const eventVisualization = useMemo(
        () =>
            formatVisualizationForPivotTableEngine(
                transformVisualizationForAnalyticsRequest(visualization)
            ),
        [visualization]
    )

    const [fetchAnalyticsData, { data }] = usePivotTableAnalyticsData()

    // TODO: implement onDataSorted and any other function/callback that cannot rely on the Redux store

    useEffect(() => {
        void fetchAnalyticsData({
            visualization:
                transformVisualizationForAnalyticsRequest(visualization),
            relativePeriodDate,
            displayProperty,
            onResponseReceived,
        })
    }, [
        displayProperty,
        relativePeriodDate,
        visualization,
        onResponseReceived,
        fetchAnalyticsData,
    ])

    const orderedData = useMemo(
        () =>
            data && visualization.sortOrder
                ? orderRowItemsByResponseRows(
                      data,
                      eventVisualization.rows.map(({ dimension }) => dimension)
                  )
                : data,
        [data, visualization.sortOrder, eventVisualization.rows]
    )

    logger.debug('PT eventVisualization', eventVisualization)
    logger.debug('PT analytics data', orderedData)

    if (!orderedData) {
        return null
    }

    return (
        <PivotTable
            visualization={eventVisualization}
            data={orderedData}
            filterText={filterText}
        />
    )
}

import type { LineListPager, RequestedPage } from '@components/line-list/types'
import { Analytics } from '@dhis2/analytics'
// eslint-disable-next-line no-restricted-imports
import { useAlert, useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { analyticsHeaderToCanonicalDimensionId } from '@modules/analytics-request'
import { EmptyResponseError } from '@modules/error/empty-response-error'
import { isAbortError } from '@modules/error/is-abort-error'
import { logger } from '@modules/logger'
import { isValueTypeNumeric } from '@modules/value-type'
import { isVisualizationWithTimeDimension } from '@modules/visualization/guards'
import { getSingleProgramFromVisualization } from '@modules/visualization/program'
import { getAnalyticsSortField } from '@modules/visualization/sorting'
import type {
    CurrentUser,
    CurrentVisualization,
    GridHeader,
    LegendSet,
    MetadataInputItem,
    UserOrgUnitMetadataItem,
} from '@types'
import { useCallback, useRef, useState } from 'react'
import { useErrorBoundary } from 'react-error-boundary'
import { getAnalyticsEndpoint } from './query-tools-common'
import {
    getAdaptedVisualization,
    getBaseRequestIdentity,
} from './query-tools-line-list'
import { useAnalyticsTotalCounts } from './use-analytics-total-counts'
import { useInFlightDedup } from './use-in-flight-dedup'

export type AnalyticsResponseMetadataItems = Record<
    string,
    MetadataInputItem
> & {
    USER_ORG_UNIT?: UserOrgUnitMetadataItem
}

export type LineListRowContext = Record<
    string,
    Record<string, { valueStatus?: string } | undefined> | undefined
>

export type LineListLegendSet = Pick<LegendSet, 'id' | 'name' | 'legends'>

export type LineListAnalyticsDataHeader = GridHeader & {
    /* Canonical store ID for this column, computed once here so the
     * wire-to-canonical translation happens exactly once per response. */
    dimensionId: string
}

export type LineListAnalyticsData = {
    headers: Array<LineListAnalyticsDataHeader>
    rows: string[][]
    rowContext?: LineListRowContext
    pager: LineListPager
    metaDataItems: AnalyticsResponseMetadataItems
    /* The legend sets the visualization's legend strategy refers to,
     * fetched here so the transformation stays synchronous. */
    legendSets: LineListLegendSet[]
}

export type LineListAnalyticsResponse = {
    headers: Array<GridHeader>
    rows: string[][]
    rowContext?: LineListRowContext
    metaData: {
        items: AnalyticsResponseMetadataItems
        pager: LineListPager
    }
}

type FetchAnalyticsDataForLLParams = {
    analyticsEngine: ReturnType<typeof Analytics.getAnalytics>
    visualization: CurrentVisualization
    pageSize: number
    page: number
    relativePeriodDate: unknown
    sortField: string | undefined
    sortDirection: 'ASC' | 'DESC' | undefined
    displayProperty: CurrentUser['settings']['displayProperty']
    totalPages: boolean
    signal: AbortSignal
}

type FetchAnalyticsDataParams = {
    visualization: CurrentVisualization
    relativePeriodDate?: string
    displayProperty: CurrentUser['settings']['displayProperty']
    pageSize: number
    page?: number
    onResponseReceived: () => void
}
type FetchAnalyticsDataFn = (params: FetchAnalyticsDataParams) => Promise<void>
type AnalyticsDataState = {
    isFetching: boolean
    data: LineListAnalyticsData | null
    /* The page the newest request asks for, while it is loading */
    requestedPage: RequestedPage | null
}
type UseAnalyticsDataResult = [FetchAnalyticsDataFn, AnalyticsDataState]
type EmptyPageAlertProps = { page: number; shownPage: number }

const fetchAnalyticsDataForLL = async ({
    analyticsEngine,
    visualization,
    pageSize,
    page,
    relativePeriodDate,
    sortField,
    sortDirection,
    displayProperty,
    totalPages,
    signal,
}: FetchAnalyticsDataForLLParams): Promise<LineListAnalyticsResponse> => {
    const { adaptedVisualization, headers, parameters } =
        getAdaptedVisualization(visualization)

    logger.debug('adaptedVisualization', adaptedVisualization)

    let req = new analyticsEngine.request()
        .fromVisualization(adaptedVisualization)
        .withParameters({
            headers,
            totalPages,
            ...(visualization.outputType !== 'EVENT'
                ? { rowContext: true }
                : {}),
            ...parameters,
        })
        .withPageSize(pageSize)
        .withPage(page)
        .withIncludeMetadataDetails()

    if (displayProperty) {
        req = req.withDisplayProperty(displayProperty.toUpperCase())
    }

    // trackedEntity request can use multiple programs
    if (visualization.outputType !== 'TRACKED_ENTITY_INSTANCE') {
        req = req
            .withProgram(getSingleProgramFromVisualization(visualization).id)
            .withOutputType(visualization.outputType)
    }

    if (visualization.outputType === 'TRACKED_ENTITY_INSTANCE') {
        const trackedEntityTypeId = visualization.trackedEntityType?.id

        if (trackedEntityTypeId) {
            req = req.withTrackedEntityType(trackedEntityTypeId)
        }
    }

    if (relativePeriodDate && isVisualizationWithTimeDimension(visualization)) {
        req = req.withRelativePeriodDate(relativePeriodDate)
    }

    if (sortField) {
        const analyticsSortField = getAnalyticsSortField(
            sortField,
            visualization.outputType
        )

        switch (sortDirection) {
            case 'ASC':
                req = req.withAsc(analyticsSortField)
                break
            case 'DESC':
                req = req.withDesc(analyticsSortField)
                break
        }
    }

    const analyticsApiEndpoint = getAnalyticsEndpoint(visualization.outputType)

    const rawResponse = await analyticsEngine[analyticsApiEndpoint].getQuery(
        req,
        { signal }
    )

    return rawResponse
}

const legendSetsQuery = {
    resource: 'legendSets',
    params: (variables: Record<string, unknown>) => ({
        // legend sets and legends have no shortName, so the name always comes from displayName
        fields: 'id,displayName~rename(name),legends[id,displayName~rename(name),startValue,endValue,color]',
        filter: `id:in:[${(variables.ids as string[]).join(',')}]`,
    }),
}

const apiFetchLegendSetsByIds = async ({
    dataEngine,
    ids,
    signal,
}: {
    dataEngine: ReturnType<typeof useDataEngine>
    ids: string[]
    signal: AbortSignal
}): Promise<LineListLegendSet[]> => {
    const legendSetsData = (await dataEngine.query(
        { legendSets: legendSetsQuery },
        {
            variables: { ids },
            signal,
        }
    )) as { legendSets: { legendSets: LineListLegendSet[] } }

    return legendSetsData.legendSets.legendSets
}

const fetchLegendSets = async ({
    legendSetIds,
    dataEngine,
    signal,
}: {
    legendSetIds: string[]
    dataEngine: ReturnType<typeof useDataEngine>
    signal: AbortSignal
}): Promise<LineListLegendSet[]> => {
    if (!legendSetIds.length) {
        return []
    }

    const legendSets = await apiFetchLegendSetsByIds({
        dataEngine,
        ids: legendSetIds,
        signal,
    })

    return legendSets
}

/* Analytics only sets a header's legendSet when the column is grouped by it */
const isGroupedByLegend = (header: GridHeader) => Boolean(header.legendSet)

export const getDataItemLegendSetId = (
    header: GridHeader,
    metaDataItems: AnalyticsResponseMetadataItems
): string | undefined => {
    if (isGroupedByLegend(header) || !isValueTypeNumeric(header.valueType)) {
        return undefined
    }
    const legendSetId = metaDataItems[header.name ?? '']?.legendSet
    return typeof legendSetId === 'string' ? legendSetId : undefined
}

export const collectLegendSetIdsToFetch = (
    {
        headers,
        metaDataItems,
    }: Pick<LineListAnalyticsData, 'headers' | 'metaDataItems'>,
    visualization: CurrentVisualization
): string[] => {
    const { legend } = visualization
    if (legend?.strategy === 'FIXED') {
        return legend.set?.id ? [legend.set.id] : []
    }
    if (legend?.strategy === 'BY_DATA_ITEM') {
        const ids = headers
            .map((header) => getDataItemLegendSetId(header, metaDataItems))
            .filter((id): id is string => Boolean(id))
        return [...new Set(ids)]
    }
    return []
}

export const toLineListAnalyticsData = ({
    response,
    visualization,
    legendSets = [],
}: {
    response: LineListAnalyticsResponse
    visualization: CurrentVisualization
    legendSets?: LineListLegendSet[]
}): LineListAnalyticsData => ({
    headers: response.headers.map((header) => ({
        ...header,
        dimensionId: analyticsHeaderToCanonicalDimensionId(
            header.name ?? '',
            visualization
        ),
    })),
    rows: response.rows,
    rowContext: response.rowContext,
    pager: response.metaData.pager,
    metaDataItems: response.metaData.items,
    legendSets,
})

export const useLineListAnalyticsData = (): UseAnalyticsDataResult => {
    const dataEngine = useDataEngine()
    const [analyticsEngine] = useState(() => Analytics.getAnalytics(dataEngine))
    const { showBoundary } = useErrorBoundary()

    const [state, setState] = useState<AnalyticsDataState>({
        isFetching: false,
        data: null,
        requestedPage: null,
    })

    const { reserve, release } = useInFlightDedup()
    const abortControllerRef = useRef<AbortController | null>(null)
    const shownPageRef = useRef(1)

    const { show: showEmptyPageAlert } = useAlert(
        ({ page, shownPage }: EmptyPageAlertProps) =>
            i18n.t(
                'Page {{- page}} not found, returned to page {{- shownPage}}',
                {
                    page,
                    shownPage,
                }
            )
    )

    const totalPages = useAnalyticsTotalCounts()

    const fetchAnalyticsData: FetchAnalyticsDataFn = useCallback(
        async ({
            visualization,
            relativePeriodDate,
            displayProperty,
            pageSize,
            page = 1,
            onResponseReceived,
        }) => {
            const requestSignature = JSON.stringify({
                ...getBaseRequestIdentity(visualization, relativePeriodDate),
                sorting: visualization.sorting ?? null,
                page,
                pageSize,
                displayProperty,
                totalPages,
            })

            if (!reserve(requestSignature)) {
                return
            }

            abortControllerRef.current?.abort()
            const abortController = new AbortController()
            abortControllerRef.current = abortController
            const { signal } = abortController

            setState((prevState) => ({
                ...prevState,
                isFetching: true,
                requestedPage: { page, pageSize },
            }))

            const { dimension: sortField, direction: sortDirection } =
                visualization.sorting?.length
                    ? visualization.sorting[0]
                    : { dimension: undefined, direction: undefined }

            try {
                const analyticsResponse = await fetchAnalyticsDataForLL({
                    analyticsEngine,
                    page,
                    pageSize,
                    relativePeriodDate,
                    sortDirection,
                    sortField,
                    visualization,
                    displayProperty,
                    totalPages,
                    signal,
                })

                if (signal.aborted) {
                    return
                }

                /* Without totals the user can go past the last page, which
                 * comes back empty. Keep showing the current page. */
                if (analyticsResponse.rows.length === 0 && page > 1) {
                    setState((prevState) => ({
                        ...prevState,
                        isFetching: false,
                        requestedPage: null,
                    }))
                    showEmptyPageAlert({
                        page,
                        shownPage: shownPageRef.current,
                    })
                    return
                }

                if (analyticsResponse.rows.length === 0) {
                    throw new EmptyResponseError()
                }

                const dataWithoutLegendSets = toLineListAnalyticsData({
                    response: analyticsResponse,
                    visualization,
                })

                const legendSetIds = collectLegendSetIdsToFetch(
                    dataWithoutLegendSets,
                    visualization
                )
                const legendSets = await fetchLegendSets({
                    legendSetIds,
                    dataEngine,
                    signal,
                })

                if (signal.aborted) {
                    return
                }

                const analyticsData: LineListAnalyticsData = {
                    ...dataWithoutLegendSets,
                    legendSets,
                }

                setState({
                    data: analyticsData,
                    isFetching: false,
                    requestedPage: null,
                })
                shownPageRef.current = page

                onResponseReceived()
            } catch (error) {
                if (signal.aborted) {
                    return
                }
                logger.error('fetch LL data error', error)
                if (isAbortError(error)) {
                    setState((prevState) => ({
                        ...prevState,
                        isFetching: false,
                        requestedPage: null,
                    }))
                } else {
                    showBoundary(error)
                }
            } finally {
                release(requestSignature)
            }
        },
        [
            analyticsEngine,
            dataEngine,
            reserve,
            release,
            showBoundary,
            showEmptyPageAlert,
            totalPages,
        ]
    )

    return [fetchAnalyticsData, state]
}

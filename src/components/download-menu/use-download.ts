import { useMetadataStore } from '@components/app-wrapper/metadata-provider/metadata-provider'
import { getAnalyticsEndpoint } from '@components/plugin-wrapper/hooks/query-tools-common'
import { getAdaptedVisualization as getAdaptedVisualizationForLL } from '@components/plugin-wrapper/hooks/query-tools-line-list'
import {
    getAdaptedVisualization as getAdaptedVisualizationForPT,
    getCellValueAnalyticsRequestParams,
} from '@components/plugin-wrapper/hooks/query-tools-pivot-table'
import { Analytics } from '@dhis2/analytics'
// eslint-disable-next-line no-restricted-imports
import { useAlert, useConfig, useDataEngine } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { useAppSelector, useCurrentUser } from '@hooks'
import {
    getAnalyticsSortOrder,
    transformVisualizationForAnalyticsRequest,
} from '@modules/analytics-request'
import { logger } from '@modules/logger'
import {
    isCurrentVisualizationNew,
    isCurrentVisualizationPersisted,
    isVisualizationEmpty,
    isVisualizationWithTimeDimension,
} from '@modules/visualization/guards'
import { getSingleProgramFromVisualization } from '@modules/visualization/program'
import { getAnalyticsSortField } from '@modules/visualization/sorting'
import { getCurrentVis } from '@store/current-vis-slice'
import { useCallback, useRef, useState } from 'react'
import { SessionEndedError, saveFile } from './save-file'
import type { DownloadFn, DownloadType, FileFormat } from './types'

const FILE_FORMATS: FileFormat[] = ['csv', 'xls', 'xlsx']

/* Formats the browser can show open in a new tab, which shows its own loading
 * state. The other formats are fetched and saved as a file, while the app
 * shows that the download is in progress. */
const opensInNewTab = (type: DownloadType, format: FileFormat) =>
    type === 'table' ? format === 'html+css' : !FILE_FORMATS.includes(format)

type AnalyticsDownloadRequest = {
    buildUrl: () => string
    buildQuery: () => Record<string, unknown>
}

type UseDownloadResult = {
    isDownloadDisabled: boolean
    isDownloading: boolean
    download: DownloadFn
}

const useDownload: (relativePeriodDate?: string) => UseDownloadResult = (
    relativePeriodDate
) => {
    const config = useConfig()
    const dataEngine = useDataEngine()
    const [analyticsEngine] = useState(() => Analytics.getAnalytics(dataEngine))

    const currentVis = useAppSelector(getCurrentVis)
    const currentUser = useCurrentUser()
    const metadataStore = useMetadataStore()
    const [isDownloading, setIsDownloading] = useState(false)
    const isDownloadingRef = useRef(false)
    const { show: showErrorAlert } = useAlert((message: string) => message, {
        critical: true,
    })

    const getDownloadUrl = useCallback(
        (req: AnalyticsDownloadRequest): URL => {
            const url = new URL(
                `${config.baseUrl}/api/${config.apiVersion}/${req.buildUrl()}`,
                `${globalThis.location.origin}${globalThis.location.pathname}`
            )

            Object.entries(req.buildQuery()).forEach(([key, value]) =>
                // TODO: buildQuery return value should be typed to avoid the need of the String casting
                url.searchParams.append(key, String(value))
            )

            return url
        },
        [config.baseUrl, config.apiVersion]
    )

    const downloadFromUrl = useCallback(
        async (url: URL, type: DownloadType, format: FileFormat) => {
            if (opensInNewTab(type, format)) {
                window.open(url, '_blank')
                return
            }
            if (isDownloadingRef.current) {
                return
            }

            isDownloadingRef.current = true
            setIsDownloading(true)
            try {
                await saveFile(url, `data.${format}`)
            } catch (error) {
                logger.error(error)
                showErrorAlert(
                    error instanceof SessionEndedError
                        ? i18n.t(
                              'Your session has ended. Log in again to download the file.'
                          )
                        : i18n.t('The file could not be downloaded')
                )
            } finally {
                isDownloadingRef.current = false
                setIsDownloading(false)
            }
        },
        [showErrorAlert]
    )

    const downloadForLL: DownloadFn = useCallback(
        ({ type, format, idScheme }) => {
            if (isVisualizationEmpty(currentVis)) {
                return
            }

            const visualization =
                transformVisualizationForAnalyticsRequest(currentVis)

            const { adaptedVisualization, headers, parameters } =
                getAdaptedVisualizationForLL(visualization)

            let req = new analyticsEngine.request()
                .withPath(
                    `${getAnalyticsEndpoint(visualization.outputType)}/query`
                )
                .withFormat(format)
                .withDisplayProperty(currentUser.settings.displayProperty)

            if (visualization.showHierarchy) {
                req = req.withHierarchyMeta()
            }

            // TEI can use multiple programs
            if (visualization.outputType !== 'TRACKED_ENTITY_INSTANCE') {
                req = req
                    .withProgram(
                        getSingleProgramFromVisualization(visualization).id
                    )
                    .withOutputType(visualization.outputType)
            } else if (visualization.trackedEntityType?.id) {
                req = req.withTrackedEntityType(
                    visualization.trackedEntityType.id
                )
            }

            if (
                relativePeriodDate &&
                isVisualizationWithTimeDimension(visualization)
            ) {
                req = req.withRelativePeriodDate(relativePeriodDate)
            }

            const sorting = visualization.sorting?.[0]
            if (sorting) {
                const sortField = getAnalyticsSortField(
                    sorting.dimension,
                    visualization.outputType
                )
                if (sorting.direction === 'ASC') {
                    req = req.withAsc(sortField)
                } else if (sorting.direction === 'DESC') {
                    req = req.withDesc(sortField)
                }
            }

            switch (type) {
                case 'table':
                    req = req
                        .fromVisualization(adaptedVisualization)
                        .withParameters({
                            ...parameters,
                            headers,
                            dataIdScheme: 'NAME',
                            outputIdScheme: 'NAME',
                            paging: false,
                        })

                    break
                case 'plain':
                    req = req
                        .fromVisualization(adaptedVisualization, true)
                        .withParameters({
                            ...parameters,
                            headers,
                            paging: false,
                        })
                        .withOutputIdScheme(idScheme)

                    // fix option set option names
                    if (idScheme === 'NAME') {
                        req = req.withParameters({ dataIdScheme: idScheme })
                    }

                    break
            }

            downloadFromUrl(getDownloadUrl(req), type, format)
        },
        [
            analyticsEngine,
            currentVis,
            currentUser.settings,
            downloadFromUrl,
            getDownloadUrl,
            relativePeriodDate,
        ]
    )

    const downloadForPT: DownloadFn = useCallback(
        ({ type, format, idScheme }) => {
            if (isVisualizationEmpty(currentVis)) {
                return
            }

            const visualization =
                transformVisualizationForAnalyticsRequest(currentVis)

            const { adaptedVisualization, parameters } =
                getAdaptedVisualizationForPT(visualization)

            let req = new analyticsEngine.request()
                .withPath(
                    `${getAnalyticsEndpoint(visualization.outputType)}/aggregate`
                )
                .withFormat(format)
                .withDisplayProperty(currentUser.settings.displayProperty)
                .withProgram(
                    getSingleProgramFromVisualization(visualization).id
                )

            if (visualization.showHierarchy) {
                req = req.withHierarchyMeta()
            }

            if (visualization.sortOrder) {
                req = req.withSortOrder(
                    getAnalyticsSortOrder(visualization.sortOrder)
                )
            }

            if (visualization.topLimit) {
                req = req.withLimit(visualization.topLimit)
            }

            const cellValueParams = getCellValueAnalyticsRequestParams(
                visualization,
                metadataStore
            )
            if (cellValueParams) {
                req = req
                    .withValue(cellValueParams.value)
                    .withAggregationType(cellValueParams.aggregationType)
            }

            if (
                relativePeriodDate &&
                isVisualizationWithTimeDimension(visualization)
            ) {
                req = req.withRelativePeriodDate(relativePeriodDate)
            }

            switch (type) {
                case 'table':
                    req = req
                        .fromVisualization(adaptedVisualization)
                        .withParameters({
                            ...parameters,
                            dataIdScheme: 'NAME',
                            outputIdScheme: 'NAME',
                            paging: false,
                        })

                    break
                case 'plain':
                    req = req
                        .fromVisualization(adaptedVisualization, true)
                        .withParameters({
                            ...parameters,
                            paging: false,
                        })
                        .withOutputIdScheme(idScheme)

                    // fix option set option names
                    if (idScheme === 'NAME') {
                        req = req.withParameters({ dataIdScheme: idScheme })
                    }

                    break
            }

            downloadFromUrl(getDownloadUrl(req), type, format)
        },
        [
            analyticsEngine,
            currentVis,
            currentUser.settings,
            metadataStore,
            downloadFromUrl,
            getDownloadUrl,
            relativePeriodDate,
        ]
    )

    const isDownloadEnabled =
        isCurrentVisualizationNew(currentVis) ||
        isCurrentVisualizationPersisted(currentVis)

    return {
        isDownloadDisabled: !isDownloadEnabled || isDownloading,
        isDownloading,
        download:
            currentVis.type === 'PIVOT_TABLE' ? downloadForPT : downloadForLL,
    }
}

export { useDownload }

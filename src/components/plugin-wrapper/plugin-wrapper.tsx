import { parseEngineError, type EngineError } from '@api/parse-engine-error'
import { useCurrentUser } from '@components/app-wrapper/cached-data/cached-data-provider'
import { useMetadataStore } from '@components/app-wrapper/metadata-provider/metadata-provider'
import { CanvasError } from '@components/canvas-error/canvas-error'
import { CanvasErrorFallback } from '@components/canvas-error/canvas-error-fallback'
import type { ColumnHeaderClickFn } from '@components/line-list/types'
import { Center, CircularLoader } from '@dhis2/ui'
import { isUnauthorizedError } from '@modules/error/unauthorized-error'
import { assertNever } from '@modules/utils/guards'
import { getVisualizationFilterText } from '@modules/visualization/filter-text'
import { isVisualizationEmpty } from '@modules/visualization/guards'
import {
    getVisualizationSubtitle,
    getVisualizationTitle,
} from '@modules/visualization/title'
import type {
    CurrentVisualization,
    DisplayedVisualization,
    EmptyVisualization,
    PluginFilters,
    Sorting,
} from '@types'
import type { FC } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { ErrorBoundary } from 'react-error-boundary'
import { FiltersNotAppliedNotice } from './filters-not-applied-notice'
import { getBaseRequestIdentity as getLineListBaseRequestIdentity } from './hooks/query-tools-line-list'
import { getBaseRequestIdentity as getPivotTableBaseRequestIdentity } from './hooks/query-tools-pivot-table'
import { LineListPlugin } from './line-list-plugin'
import { PivotTablePlugin } from './pivot-table-plugin'
import classes from './styles/plugin-wrapper.module.css'

const getBaseRequestIdentity = (
    currentVis: CurrentVisualization,
    relativePeriodDate?: string
) => {
    switch (currentVis.type) {
        case 'LINE_LIST':
            return getLineListBaseRequestIdentity(
                currentVis,
                relativePeriodDate
            )
        case 'PIVOT_TABLE':
            return getPivotTableBaseRequestIdentity(
                currentVis,
                relativePeriodDate
            )
        default:
            return assertNever(currentVis.type)
    }
}

type PluginWrapperProps = {
    visualization: DisplayedVisualization | EmptyVisualization
    filters?: PluginFilters
    isInDashboard?: boolean
    isInModal?: boolean // passed when viewing an intepretation via the InterpretationModal from analytics
    isVisualizationLoading?: boolean
    visualizationLoadError?: EngineError
    onRetryLoad?: () => void
    onColumnHeaderClick?: ColumnHeaderClickFn
    onDataSorted?: (sorting: Sorting | undefined) => void
    /* The app shows a 401 over the whole app; without this handler it shows
     * on the canvas */
    onUnauthorizedError?: (error: EngineError) => void
}

export const PluginWrapper: FC<PluginWrapperProps> = ({
    visualization,
    filters,
    isInDashboard = false,
    isInModal = false,
    isVisualizationLoading = false,
    visualizationLoadError,
    onRetryLoad,
    onColumnHeaderClick,
    onDataSorted,
    onUnauthorizedError,
}) => {
    /* relativePeriodDate is the only applied filter (ou/pe/yourDimensions are
     * ignored — see FiltersNotAppliedNotice), so it feeds the request identity
     * and the fetch. */
    const relativePeriodDate = filters?.relativePeriodDate

    /* Canvas remount key: changing it clears errors and resets sort and page.
     * It's the request identity (visualization + relativePeriodDate), so a
     * period change remounts while sort/page refetch in place. */
    const requestKey = useMemo(
        () =>
            isVisualizationEmpty(visualization)
                ? ''
                : JSON.stringify(
                      getBaseRequestIdentity(visualization, relativePeriodDate)
                  ),
        [visualization, relativePeriodDate]
    )

    const metadataStore = useMetadataStore()
    const {
        settings: { uiLocale: locale, displayProperty },
    } = useCurrentUser()

    const visualizationWithTitle = useMemo(
        () =>
            isVisualizationEmpty(visualization)
                ? visualization
                : {
                      ...visualization,
                      title: getVisualizationTitle(
                          visualization,
                          metadataStore
                      ),
                      subtitle: getVisualizationSubtitle(visualization),
                  },
        [visualization, metadataStore]
    )

    const filterText = useMemo(
        () =>
            isVisualizationEmpty(visualization)
                ? undefined
                : getVisualizationFilterText({
                      visualization,
                      metadataStore,
                      locale,
                  }),
        [visualization, metadataStore, locale]
    )

    /* Kept here, outside the boundary keyed by requestKey, so a chosen page
     * size outlives the remount on a new request */
    const [lineListPageSize, setLineListPageSize] = useState(100)

    const [hasAnalyticsData, setHasAnalyticsData] = useState(false)

    const onResponseReceived = useCallback(() => {
        setHasAnalyticsData(true)
    }, [])

    useEffect(() => {
        if (isVisualizationLoading === true) {
            // Reset hasAnalyticsData when a new visualization is fetched as we know it will need to re-fetch analytics.
            // This allows the spinner to show until the analytics response is available and onResponseReceived
            // changes hasAnalyticsData to true.
            setHasAnalyticsData(false)
        }
    }, [isVisualizationLoading])

    const onAnalyticsError = useCallback(
        (error: unknown) => {
            const engineError = parseEngineError(error)
            if (isUnauthorizedError(engineError)) {
                onUnauthorizedError?.(engineError)
            }
        },
        [onUnauthorizedError]
    )

    useEffect(() => {
        /* The plugin remounts when requestKey changes, so reset this wrapper's
         * local state too */
        setHasAnalyticsData(false)
    }, [requestKey])

    /* A fetch failure shows on the canvas with a Retry; a processing failure
     * ('runtime') is thrown so the shell error boundary shows a reload screen.
     * Checked before the empty guard, since a failed load leaves the
     * visualization empty. */
    if (visualizationLoadError) {
        if (visualizationLoadError.type === 'runtime') {
            throw new Error(visualizationLoadError.message)
        }
        return (
            <CanvasError error={visualizationLoadError} onRetry={onRetryLoad} />
        )
    }

    if (isVisualizationEmpty(visualizationWithTitle)) {
        return null
    }

    /* Wrapping the whole region means an analytics error replaces the spinner
     * instead of overlapping it. Retry resets hasAnalyticsData (already true
     * after a page/sort refetch) so the spinner shows during the retry. */
    return (
        <ErrorBoundary
            key={requestKey}
            FallbackComponent={CanvasErrorFallback}
            onError={onAnalyticsError}
            onReset={() => setHasAnalyticsData(false)}
        >
            <div className={classes.pluginWrapper}>
                {(isVisualizationLoading || !hasAnalyticsData) && (
                    <Center>
                        <CircularLoader />
                    </Center>
                )}
                <FiltersNotAppliedNotice
                    filters={filters}
                    isLoading={isVisualizationLoading || !hasAnalyticsData}
                />
                {visualizationWithTitle.type === 'LINE_LIST' && (
                    <LineListPlugin
                        displayProperty={displayProperty}
                        visualization={visualizationWithTitle}
                        filterText={filterText}
                        relativePeriodDate={relativePeriodDate}
                        isInDashboard={isInDashboard}
                        isInModal={isInModal}
                        onColumnHeaderClick={onColumnHeaderClick}
                        onDataSorted={onDataSorted}
                        onResponseReceived={onResponseReceived}
                        pageSize={lineListPageSize}
                        onPageSizeChange={setLineListPageSize}
                    />
                )}
                {visualizationWithTitle.type === 'PIVOT_TABLE' && (
                    <PivotTablePlugin
                        displayProperty={displayProperty}
                        visualization={visualizationWithTitle}
                        filterText={filterText}
                        relativePeriodDate={relativePeriodDate}
                        isInDashboard={isInDashboard}
                        isInModal={isInModal}
                        onResponseReceived={onResponseReceived}
                    />
                )}
            </div>
        </ErrorBoundary>
    )
}

import { getVisualizationQueryFields } from '@api/event-visualizations-api'
import { parseEngineError } from '@api/parse-engine-error'
import { useCurrentUser } from '@components/app-wrapper/cached-data/cached-data-provider'
import { PluginCachedDataProvider } from '@components/app-wrapper/cached-data/plugin-cached-data-provider'
import {
    PluginMetadataProvider,
    useMetadataStore,
} from '@components/app-wrapper/metadata-provider/metadata-provider'
import { PluginWrapper } from '@components/plugin-wrapper/plugin-wrapper'
import { DashboardPluginWrapper } from '@dhis2/analytics'
/* useDataQuery, not the RTK-query hooks: the plugin carries no app store (see
 * CLAUDE.md > plugin providers). */
// eslint-disable-next-line no-restricted-imports
import { useDataQuery } from '@dhis2/app-runtime'
import { logger } from '@modules/logger'
import { toCurrentVis } from '@modules/visualization/current-vis'
import { normalizeApiSavedVisualization } from '@modules/visualization/normalize-legacy'
import type {
    ApiSavedVisualization,
    DashboardPluginProps,
    DisplayedVisualization,
    EmptyVisualization,
} from '@types'
import { useEffect, useMemo, useState, type FC } from 'react'
import './locales/index.js'

const DashboardPluginContent: FC<DashboardPluginProps> = (props) => {
    logger.debug('DashboardPlugin props', props)
    logger.debug('vis id', props.visualizationId)

    const metadataStore = useMetadataStore()
    const { displayNameProperty } = useCurrentUser().settings

    /* A dashboard item is bound to a fixed visualization id, so we only fetch
     * on mount. */
    const { data, error, loading, refetch } = useDataQuery({
        eventVisualization: {
            resource: 'eventVisualizations',
            id: props.visualizationId,
            params: {
                fields: getVisualizationQueryFields(displayNameProperty),
            },
        },
    })

    // Mirror the in-app load pipeline (see store/thunks.ts): normalise the
    // raw API response once; the metadata store consumes the SavedVisualization
    // and the plugin consumes the CurrentVisualization-shaped subset.
    const savedVisualization = useMemo(() => {
        const apiVis = data?.eventVisualization as
            ApiSavedVisualization | undefined
        return apiVis ? normalizeApiSavedVisualization(apiVis) : undefined
    }, [data])

    /* PluginWrapper reads the visualization's metadata while rendering and in
     * its effects, which React runs before this component's, so the
     * visualization is only passed down once the store has it. */
    const [isMetadataStorePopulated, setIsMetadataStorePopulated] =
        useState(false)

    useEffect(() => {
        if (savedVisualization) {
            metadataStore.setVisualizationMetadata(savedVisualization)
            setIsMetadataStorePopulated(true)
        }
    }, [savedVisualization, metadataStore])

    const currentVisualization = useMemo<
        DisplayedVisualization | EmptyVisualization
    >(
        () =>
            savedVisualization && isMetadataStorePopulated
                ? {
                      ...toCurrentVis(savedVisualization),
                      displayTitle: savedVisualization.displayTitle,
                      displaySubtitle: savedVisualization.displaySubtitle,
                  }
                : {},
        [savedVisualization, isMetadataStorePopulated]
    )

    const visualizationLoadError = useMemo(
        () => (error ? parseEngineError(error) : undefined),
        [error]
    )

    logger.debug(
        'dp currentVisualization',
        currentVisualization,
        'loading',
        loading
    )

    return (
        <DashboardPluginWrapper {...props}>
            {(pluginProps: DashboardPluginProps) => (
                <PluginWrapper
                    filters={pluginProps.filters}
                    visualization={currentVisualization}
                    visualizationLoadError={visualizationLoadError}
                    onRetryLoad={() => void refetch()}
                    isVisualizationLoading={loading}
                    isInDashboard
                />
            )}
        </DashboardPluginWrapper>
    )
}

const DashboardPlugin: FC<DashboardPluginProps> = (props) => (
    <PluginCachedDataProvider>
        <PluginMetadataProvider>
            <DashboardPluginContent {...props} />
        </PluginMetadataProvider>
    </PluginCachedDataProvider>
)

// eslint-disable-next-line import/no-default-export
export default DashboardPlugin

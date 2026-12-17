import { aggregationTypeDisplayNames } from '@constants/aggregation-types'
import i18n from '@dhis2/d2-i18n'
import { resolveAggregationType } from '@modules/dimension/aggregation-type'
import { getCellValueMetadataItemOrThrow } from '@modules/dimension/cell-value'
import { isPopulatedString } from '@modules/utils/guards'
import type {
    CurrentVisualization,
    DisplayedVisualization,
    EmptyVisualization,
    MetadataStore,
    SavedVisualization,
} from '@types'

const getCountOrListTitle = (
    label: string,
    visualization: CurrentVisualization
): string =>
    visualization.type === 'PIVOT_TABLE'
        ? i18n.t('{{- label}} count', { label })
        : i18n.t('{{- label}} list', { label })

type VisualizationWithCustomValue = CurrentVisualization & {
    value: { id: string }
    aggregationType: NonNullable<CurrentVisualization['aggregationType']>
}

const hasCustomValue = (
    visualization: CurrentVisualization
): visualization is VisualizationWithCustomValue =>
    visualization.type === 'PIVOT_TABLE' &&
    Boolean(visualization.value?.id) &&
    Boolean(visualization.aggregationType)

const getCustomValueTitle = (
    visualization: VisualizationWithCustomValue,
    metadataStore: MetadataStore
): string => {
    const item = getCellValueMetadataItemOrThrow(
        visualization.value,
        visualization,
        metadataStore
    )
    const aggregationType = resolveAggregationType(
        visualization.aggregationType,
        item
    )

    return `${item.name} · ${aggregationTypeDisplayNames[aggregationType]}`
}

const getTrackedEntityTitle = (
    visualization: CurrentVisualization,
    metadataStore: MetadataStore
): string => {
    const tetId = visualization.trackedEntityType?.id
    if (!tetId) {
        throw new Error(
            'A tracked entity visualization has no tracked entity type'
        )
    }
    const tet = metadataStore.getMetadataItemOrThrow(tetId)
    const pluralLabel =
        'displayTrackedEntityTypesLabel' in tet
            ? tet.displayTrackedEntityTypesLabel
            : undefined

    return isPopulatedString(pluralLabel)
        ? pluralLabel
        : getCountOrListTitle(tet.name, visualization)
}

export const getAutoTitle = (
    visualization: CurrentVisualization,
    metadataStore: MetadataStore
): string => {
    if (hasCustomValue(visualization)) {
        return getCustomValueTitle(visualization, metadataStore)
    }

    if (visualization.outputType === 'TRACKED_ENTITY_INSTANCE') {
        return getTrackedEntityTitle(visualization, metadataStore)
    }

    const program = visualization.programDimensions?.[0]

    if (visualization.outputType === 'ENROLLMENT') {
        if (isPopulatedString(program?.displayEnrollmentsLabel)) {
            return program.displayEnrollmentsLabel
        }
        if (isPopulatedString(program?.displayEnrollmentLabel)) {
            return getCountOrListTitle(
                program.displayEnrollmentLabel,
                visualization
            )
        }
        return i18n.t('Enrollments')
    }

    if (isPopulatedString(program?.displayEventsLabel)) {
        return program.displayEventsLabel
    }
    if (isPopulatedString(program?.displayEventLabel)) {
        return getCountOrListTitle(program.displayEventLabel, visualization)
    }
    return i18n.t('Events')
}

const getTranslatedText = (
    text: string | undefined,
    translation: string | undefined
): string | undefined =>
    isPopulatedString(text) && isPopulatedString(translation)
        ? translation
        : text

export const getVisualizationTitle = (
    visualization: DisplayedVisualization,
    metadataStore: MetadataStore
): string | undefined => {
    if (visualization.hideTitle) {
        return undefined
    }
    if (isPopulatedString(visualization.title)) {
        return getTranslatedText(
            visualization.title,
            visualization.displayTitle
        )
    }
    return getAutoTitle(visualization, metadataStore)
}

export const getVisualizationSubtitle = (
    visualization: DisplayedVisualization
): string | undefined =>
    getTranslatedText(visualization.subtitle, visualization.displaySubtitle)

/* The server fills a display field with the translation for the user's locale,
 * or with the original when there is none. Without a translation, the display
 * field follows an edit to the original until the visualization is fetched
 * again. */
const getDisplayText = (
    text: string | undefined,
    savedText: string | undefined,
    savedDisplayText: string | undefined
): string | undefined =>
    savedText === savedDisplayText ? text : savedDisplayText

export const withDisplayTitles = (
    visualization: CurrentVisualization,
    savedVis: SavedVisualization | EmptyVisualization
): DisplayedVisualization => ({
    ...visualization,
    displayTitle: getDisplayText(
        visualization.title,
        savedVis.title,
        savedVis.displayTitle
    ),
    displaySubtitle: getDisplayText(
        visualization.subtitle,
        savedVis.subtitle,
        savedVis.displaySubtitle
    ),
})

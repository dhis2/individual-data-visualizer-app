import { useCurrentUser } from '@components/app-wrapper/cached-data/cached-data-provider'
import {
    useMetadataStore,
    type UseMetadataStoreReturnValue,
} from '@components/app-wrapper/metadata-provider/metadata-provider'
import {
    getDataItemLegendSetId,
    type AnalyticsResponseMetadataItems,
    type LineListAnalyticsData,
    type LineListAnalyticsDataHeader,
    type LineListLegendSet,
    type LineListRowContext,
} from '@components/plugin-wrapper/hooks/use-line-list-analytics-data'
import { getColorByValueFromLegendSet, formatValue } from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import { headersMap } from '@modules/analytics-request'
import { formatBooleanValue, isBooleanValue } from '@modules/conditions'
import { extractPlainDimensionId } from '@modules/dimension/ids'
import {
    getDimensionLabel,
    getDimensionSuffix,
    getSuffixContext,
} from '@modules/dimension/suffix'
import { getStatusName, isStatus } from '@modules/status'
import { isValueTypeNumeric } from '@modules/value-type'
import type {
    CurrentVisualization,
    DimensionMetadataItem,
    LegendSet,
    MetadataInputItem,
    ValueType,
} from '@types'
import moment from 'moment'
import { useMemo } from 'react'
import type { LineListPager } from './types'

export type LineListHeader = {
    name: string
    displayText: string
    dimensionId: string
}
export type LineListCellData = {
    formattedValue: string
    value: string
    backgroundColor?: string
    isUndefined?: boolean
    isUrl?: boolean
    shouldNotWrap?: boolean
    textColor?: string
}
export type LineListRow = Array<LineListCellData>
export type LineListData = {
    headers: Array<LineListHeader>
    rows: Array<LineListRow>
    pager: LineListPager
    legendSets: LegendSet[]
}

type TransformedLineListHeader = Omit<
    LineListAnalyticsDataHeader,
    'legendSet'
> & {
    /* Resolved from the fetched legend sets based on legend strategy; not
     * every header carries one (e.g. non-numeric columns, or visualizations
     * without a legend). */
    legendSet?: LineListLegendSet
    /* Stage/program disambiguation suffix, combined with `column` at render. */
    dimensionSuffix?: string
}

type ResolveLegendSetArgs = {
    header: LineListAnalyticsDataHeader
    legend: CurrentVisualization['legend']
    metaDataItems: AnalyticsResponseMetadataItems
    legendSets: LineListLegendSet[]
}

type TransformHeadersArgs = {
    analyticsData: LineListAnalyticsData
    visualization: CurrentVisualization
    metadataStore: UseMetadataStoreReturnValue
}

type OptionSetMetaDataItem = MetadataInputItem & {
    options: Array<{ code?: string; uid?: string }>
}

type FormatCellValueArgs = {
    rawValue: string
    header: TransformedLineListHeader
    visualization: CurrentVisualization
    metaDataItems: AnalyticsResponseMetadataItems
    isUndefined: boolean
    listFormatter: Intl.ListFormat
}

type TransformLineListDataArgs = {
    analyticsData: LineListAnalyticsData
    visualization: CurrentVisualization
    metadataStore: UseMetadataStoreReturnValue
    locale: string
}

const NOT_DEFINED_VALUE = 'ND'

const NON_WRAPPING_VALUE_TYPES_LOOKUP = new Set<ValueType>([
    'NUMBER',
    'INTEGER',
    'INTEGER_POSITIVE',
    'INTEGER_NEGATIVE',
    'INTEGER_ZERO_OR_POSITIVE',
    'PERCENTAGE',
    'UNIT_INTERVAL',
    'TIME',
    'DATE',
    'DATETIME',
    'PHONE_NUMBER',
])

const DATE_VALUE_TYPES: ValueType[] = ['DATE', 'DATETIME']
const TIME_DIMENSION_HEADER_NAMES = new Set([
    headersMap.eventDate,
    headersMap.enrollmentDate,
    headersMap.incidentDate,
    headersMap.scheduledDate,
])
const STATUS_HEADER_NAMES = new Set([
    headersMap.eventStatus,
    headersMap.programStatus,
])
const USER_HEADER_NAMES = new Set([
    headersMap.createdBy,
    headersMap.lastUpdatedBy,
])
/* Analytics builds a user's display name as "surname, firstname (username)"
 * and returns the empty frame ",  ()" when no user is recorded (DHIS2-15225). */
const EMPTY_USER_DISPLAY_NAME_PATTERN = /^,\s*\(\)$/

const isStageOffsetInteger = (stageOffset: unknown): stageOffset is number =>
    Number.isInteger(stageOffset)

export const getHeaderDisplayText = (
    header: Pick<
        TransformedLineListHeader,
        'column' | 'stageOffset' | 'dimensionSuffix'
    >
) => {
    const { column, stageOffset, dimensionSuffix } = header

    if (!column) {
        return ''
    }

    const label = getDimensionLabel(column, dimensionSuffix)

    if (isStageOffsetInteger(stageOffset)) {
        let repetitionSuffix

        if (stageOffset === 0) {
            repetitionSuffix = i18n.t('most recent')
        } else if (stageOffset === 1) {
            repetitionSuffix = i18n.t('oldest')
        } else if (stageOffset > 1) {
            repetitionSuffix = i18n.t('oldest {{- repeatEventIndex}}', {
                repeatEventIndex: `+${stageOffset - 1}`,
            })
        } else if (stageOffset < 0) {
            repetitionSuffix = i18n.t('most recent {{- repeatEventIndex}}', {
                repeatEventIndex: stageOffset,
            })
        }

        return i18n.t('{{- label}} ({{- repetition}})', {
            label,
            repetition: repetitionSuffix,
        })
    }

    return label
}

const resolveLegendSet = ({
    header,
    legend,
    metaDataItems,
    legendSets,
}: ResolveLegendSetArgs): LineListLegendSet | undefined => {
    if (!legendSets.length || !isValueTypeNumeric(header.valueType)) {
        return undefined
    }
    if (legend?.strategy === 'FIXED') {
        return legendSets[0]
    }
    if (legend?.strategy === 'BY_DATA_ITEM') {
        const legendSetId = getDataItemLegendSetId(header, metaDataItems)
        return legendSets.find((legendSet) => legendSet.id === legendSetId)
    }
    return undefined
}

export const transformHeaders = ({
    analyticsData,
    visualization,
    metadataStore,
}: TransformHeadersArgs): Array<TransformedLineListHeader> => {
    const storeMetadata: Record<string, DimensionMetadataItem> = {}
    for (const header of analyticsData.headers) {
        const item = metadataStore.getDimensionMetadataItem(header.dimensionId)
        if (item) {
            storeMetadata[header.dimensionId] = item
        }
    }

    const metadata = { ...analyticsData.metaDataItems, ...storeMetadata }

    /* Only the headers with dimension metadata in the store; other headers
     * (e.g. value columns) have none and getSuffixContext would throw. */
    const suffixContext = getSuffixContext(
        Object.keys(storeMetadata),
        metadataStore
    )

    return analyticsData.headers.map((header): TransformedLineListHeader => ({
        ...header,
        legendSet: resolveLegendSet({
            header,
            legend: visualization.legend,
            metaDataItems: analyticsData.metaDataItems,
            legendSets: analyticsData.legendSets,
        }),
        column: metadata[header.dimensionId]?.name ?? header.dimensionId,
        dimensionSuffix: storeMetadata[header.dimensionId]
            ? getDimensionSuffix(
                  storeMetadata[header.dimensionId],
                  suffixContext
              )
            : undefined,
    }))
}

const isValueUndefined = (
    rowContext: LineListRowContext | undefined,
    rowIndex: number,
    columnIndex: number
) => rowContext?.[rowIndex]?.[columnIndex]?.valueStatus === NOT_DEFINED_VALUE

const cellValueShouldNotWrap = (header: TransformedLineListHeader) =>
    NON_WRAPPING_VALUE_TYPES_LOOKUP.has(header.valueType) && !header.optionSet

/* Analytics types the time dimensions (event/enrollment/incident/scheduledDate)
 * as DATETIME, but they only carry a date (DHIS2-17855). */
const formatDateLikeValue = (
    value: string,
    header: TransformedLineListHeader,
    dimensionId: string
): string => {
    const includeTime =
        !TIME_DIMENSION_HEADER_NAMES.has(dimensionId) &&
        (dimensionId === headersMap.lastUpdated ||
            header.valueType === 'DATETIME')
    return moment(value).format(includeTime ? 'yyyy-MM-DD HH:mm' : 'yyyy-MM-DD')
}

const lookupOptionSetOptionMetadata = (
    optionSetId: string,
    code: string,
    metaDataItems: AnalyticsResponseMetadataItems
) => {
    const optionSetMetaData = metaDataItems?.[optionSetId] as
        OptionSetMetaDataItem | undefined

    if (optionSetMetaData) {
        const optionId = optionSetMetaData.options.find(
            (option) => option.code === code
        )?.uid

        return optionId ? metaDataItems[optionId] : undefined
    }

    return undefined
}

/* Resolves the raw analytics value to a human-readable one: booleans to
 * Yes/No, option codes to option names, metadata item IDs (e.g. legend IDs
 * for values grouped by legend) to their names. */
const resolveCellValue = ({
    rawValue,
    header,
    metaDataItems,
    isUndefined,
    listFormatter,
}: {
    rawValue: string
    header: TransformedLineListHeader
    metaDataItems: AnalyticsResponseMetadataItems
    isUndefined: boolean
    listFormatter: Intl.ListFormat
}) => {
    if (!rawValue) {
        return rawValue
    }

    switch (header.valueType) {
        case 'BOOLEAN':
        case 'TRUE_ONLY':
            if (isUndefined) {
                return ''
            }
            return isBooleanValue(rawValue)
                ? formatBooleanValue(rawValue)
                : rawValue
        default: {
            const { optionSet: optionSetId } = header
            if (optionSetId) {
                return listFormatter.format(
                    rawValue
                        .split(',')
                        .map(
                            (code) =>
                                lookupOptionSetOptionMetadata(
                                    optionSetId,
                                    code,
                                    metaDataItems
                                )?.name || code
                        )
                )
            }

            return metaDataItems[rawValue]?.name || rawValue
        }
    }
}

export const formatCellValue = ({
    rawValue,
    header,
    visualization,
    metaDataItems,
    isUndefined,
    listFormatter,
}: FormatCellValueArgs): { value: string; formattedValue: string } => {
    // header.name might be prefixed with programStage.id
    const dimensionId = extractPlainDimensionId(header.name)

    if (
        USER_HEADER_NAMES.has(dimensionId) &&
        EMPTY_USER_DISPLAY_NAME_PATTERN.test(rawValue)
    ) {
        return { value: '', formattedValue: '' }
    }

    const value = resolveCellValue({
        rawValue,
        header,
        metaDataItems,
        isUndefined,
        listFormatter,
    })

    /* Analytics adds untranslated status names to the response metadata when
     * the status is filtered, so the name is looked up by the raw status. */
    if (dimensionId && STATUS_HEADER_NAMES.has(dimensionId)) {
        return {
            value,
            formattedValue: isStatus(rawValue)
                ? getStatusName(rawValue)
                : value,
        }
    }

    if (DATE_VALUE_TYPES.includes(header.valueType)) {
        return {
            value,
            formattedValue:
                value && formatDateLikeValue(value, header, dimensionId),
        }
    }

    if (header.valueType === 'AGE') {
        return {
            value,
            formattedValue: value && moment(value).format('yyyy-MM-DD'),
        }
    }

    return {
        value,
        formattedValue: formatValue(
            value,
            header.valueType || 'TEXT',
            header.optionSet
                ? {}
                : {
                      digitGroupSeparator: visualization.digitGroupSeparator,
                      skipRounding: false,
                  }
        ),
    }
}

/* TODO: Figure out what the reasoning is behind this and refactor,
 * or clarify with comments */
const extractLegendSets = (
    headers: TransformedLineListHeader[]
): LegendSet[] => {
    const allLegendSets = headers.reduce<
        NonNullable<TransformedLineListHeader['legendSet']>[]
    >((acc, header) => {
        if (header.legendSet) {
            acc.push(header.legendSet)
        }
        return acc
    }, [])
    return allLegendSets.filter(
        (e, index) =>
            allLegendSets.findIndex((a) => a.id === e.id) === index &&
            e.legends?.length
    )
}

export const transformLineListData = ({
    analyticsData,
    visualization,
    metadataStore,
    locale,
}: TransformLineListDataArgs): LineListData => {
    const listFormatter = new Intl.ListFormat(locale, { style: 'narrow' })
    const transformedHeaders = transformHeaders({
        analyticsData,
        visualization,
        metadataStore,
    })
    const headers = transformedHeaders.map((header) => ({
        name: header.name ?? '',
        displayText: getHeaderDisplayText(header),
        dimensionId: header.dimensionId,
    }))
    const rows = analyticsData.rows.map((row, rowIndex) =>
        row.map((rawValue, columnIndex) => {
            const header = transformedHeaders[columnIndex]
            const isUndefined = isValueUndefined(
                analyticsData.rowContext,
                rowIndex,
                columnIndex
            )
            const { value, formattedValue } = formatCellValue({
                rawValue,
                header,
                visualization,
                metaDataItems: analyticsData.metaDataItems,
                isUndefined,
                listFormatter,
            })
            return {
                formattedValue,
                value,
                backgroundColor:
                    visualization.legend?.style === 'FILL'
                        ? getColorByValueFromLegendSet(header.legendSet, value)
                        : undefined,
                isUndefined,
                isUrl: header.valueType === 'URL',
                shouldNotWrap: cellValueShouldNotWrap(header),
                textColor:
                    visualization.legend?.style === 'TEXT'
                        ? getColorByValueFromLegendSet(header.legendSet, value)
                        : undefined,
            }
        })
    )
    const legendSets = extractLegendSets(transformedHeaders)

    return { headers, rows, pager: analyticsData.pager, legendSets }
}

export const useTransformedLineListData = (
    analyticsData: LineListAnalyticsData,
    visualization: CurrentVisualization
): LineListData => {
    const metadataStore = useMetadataStore()
    const locale = useCurrentUser().settings.uiLocale
    return useMemo(
        () =>
            transformLineListData({
                analyticsData,
                visualization,
                metadataStore,
                locale,
            }),
        [analyticsData, visualization, metadataStore, locale]
    )
}

import {
    analyticsHeaderToCanonicalDimensionId,
    getHeadersMap,
    getLineListHeaderNames,
    OU_NAME_HIERARCHY_HEADER,
    transformVisualizationForAnalyticsRequest,
} from '@modules/analytics-request'
import { REPETITION_INDEX_PATTERN } from '@modules/dimension/ids'
import type { SortingObject } from '@store/vis-ui-config-slice'
import type {
    CurrentVisualization,
    DimensionId,
    OutputType,
    SavedVisualization,
    Sorting,
} from '@types'

type SortColumn = Omit<SortingObject, 'direction'>

/* Analytics sorts a line list by the name of one of its headers, so those are
 * the names a sort can use. A pivot table is not sorted by a column. */
const getSortableHeaderNames = (
    analyticsVisualization: CurrentVisualization
): string[] =>
    analyticsVisualization.type === 'LINE_LIST'
        ? getLineListHeaderNames(analyticsVisualization).flat()
        : []

const getSortColumn = (
    headerName: string,
    analyticsVisualization: CurrentVisualization
): SortColumn => {
    const repetitionMatch = REPETITION_INDEX_PATTERN.exec(headerName)
    const dimensionId = analyticsHeaderToCanonicalDimensionId(
        headerName,
        analyticsVisualization
    )

    return repetitionMatch
        ? { dimensionId, repetitionIndex: Number(repetitionMatch[1]) }
        : { dimensionId }
}

const isSameColumn = (a: SortColumn, b: SortColumn): boolean =>
    a.dimensionId === b.dimensionId && a.repetitionIndex === b.repetitionIndex

const getWireDimension = (headerName: string): string =>
    headerName.slice(headerName.lastIndexOf('.') + 1)

/* The Line Listing app saves a sort on the event org unit with the hierarchy
 * shown as the bare `ounamehierarchy`, while its header is
 * `stageId.ounamehierarchy`. In events/query the bare name always means the
 * event org unit. */
const isBareEventHierarchySort = (
    savedDimension: string,
    visualization: CurrentVisualization
): boolean =>
    visualization.outputType === 'EVENT' &&
    savedDimension === OU_NAME_HIERARCHY_HEADER

/* In a tracked entity line list the Line Listing app saves a sort on a stage
 * item as `programId.stageId.dimensionId`, while this app's header for it is
 * `stageId.dimensionId`. Analytics sorts the same by either. */
const withoutProgramPrefix = (
    savedDimension: string,
    visualization: CurrentVisualization
): string | undefined => {
    if (visualization.outputType !== 'TRACKED_ENTITY_INSTANCE') {
        return undefined
    }
    const [programId, ...stageDimension] = savedDimension.split('.')
    const isLayoutProgram = [
        ...(visualization.columns ?? []),
        ...(visualization.rows ?? []),
    ].some((dim) => dim.program?.id === programId)

    return isLayoutProgram && stageDimension.length === 2
        ? stageDimension.join('.')
        : undefined
}

/* The Line Listing app saves a sort on a column whose header has no prefix
 * under the column's dimension id (`eventDate`) instead of its header name
 * (`eventdate`), and analytics rejects the dimension id. */
const findSortedHeaderName = (
    savedDimension: string,
    visualization: CurrentVisualization
): string | undefined => {
    const headerNames = getSortableHeaderNames(
        transformVisualizationForAnalyticsRequest(visualization)
    )

    if (headerNames.includes(savedDimension)) {
        return savedDimension
    }

    const stageHeaderName = withoutProgramPrefix(savedDimension, visualization)

    if (stageHeaderName && headerNames.includes(stageHeaderName)) {
        return stageHeaderName
    }

    if (isBareEventHierarchySort(savedDimension, visualization)) {
        return headerNames.find(
            (headerName) =>
                getWireDimension(headerName) === OU_NAME_HIERARCHY_HEADER
        )
    }

    const wireDimension =
        getHeadersMap(visualization)[savedDimension as DimensionId]

    return wireDimension
        ? headerNames.find(
              (headerName) => getWireDimension(headerName) === wireDimension
          )
        : undefined
}

/* Turns a saved sort into the header name analytics sorts by, or drops it when
 * it names no column of the line list. Any change marks the visualization
 * legacy: saving it in place can lose or break the sort in the Line Listing
 * app. */
export const normalizeSavedSorting = (
    visualization: SavedVisualization
): void => {
    const savedSorting = visualization.sorting ?? []
    const [sorting] = savedSorting
    const headerName =
        sorting && findSortedHeaderName(sorting.dimension, visualization)

    visualization.sorting = headerName
        ? [{ dimension: headerName, direction: sorting.direction }]
        : undefined

    const keepsSavedSorting =
        savedSorting.length === 0 ||
        (savedSorting.length === 1 && headerName === sorting.dimension)

    if (!keepsSavedSorting) {
        visualization.legacy = true
    }
}

export const getVisUiConfigSorting = (
    sorting: Sorting[] | undefined,
    visualization: CurrentVisualization
): SortingObject | undefined => {
    const [firstSorting] = sorting ?? []

    return firstSorting
        ? {
              ...getSortColumn(
                  firstSorting.dimension,
                  transformVisualizationForAnalyticsRequest(visualization)
              ),
              direction: firstSorting.direction,
          }
        : undefined
}

/* The sort as the header name the line list has for its column now, or
 * nothing when the line list no longer has that column. */
export const getLineListSorting = (
    sorting: SortingObject | undefined,
    visualization: CurrentVisualization
): Sorting[] | undefined => {
    if (!sorting) {
        return undefined
    }

    const analyticsVisualization =
        transformVisualizationForAnalyticsRequest(visualization)
    const headerName = getSortableHeaderNames(analyticsVisualization).find(
        (name) =>
            isSameColumn(getSortColumn(name, analyticsVisualization), sorting)
    )

    return headerName
        ? [{ dimension: headerName, direction: sorting.direction }]
        : undefined
}

/* TODO: events/query returns the event org unit's hierarchy header as
 * `stageId.ounamehierarchy` but rejects that name as a sort (DHIS2-22622).
 * The bare `ounamehierarchy` sorts the same column there, so it is sent
 * instead until analytics accepts the header name. */
export const getAnalyticsSortField = (
    headerName: string,
    outputType: OutputType
): string =>
    outputType === 'EVENT' &&
    getWireDimension(headerName) === OU_NAME_HIERARCHY_HEADER
        ? OU_NAME_HIERARCHY_HEADER
        : headerName

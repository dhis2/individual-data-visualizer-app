import {
    DROPPED_LEGACY_DIMENSIONS,
    ENROLLMENT_SCOPED_DIMENSION_IDS,
    REPETITION_INDEX_PATTERN,
} from '@modules/dimension/ids'
import {
    toAppLocalDimensions,
    transformDimensions,
} from '@modules/dimension/translation'
import { getTetId } from '@modules/visualization/tracked-entity-type'
import type {
    CurrentVisualization,
    DimensionId,
    DimensionRecord,
    OutputType,
} from '@types'

export const headersMap: Record<DimensionId, string> = {
    ou: 'ouname',
    programStatus: 'programstatus',
    eventStatus: 'eventstatus',
    completed: 'completed',
    created: 'created',
    createdBy: 'createdbydisplayname',
    lastUpdatedBy: 'lastupdatedbydisplayname',
    eventDate: 'eventdate',
    enrollmentDate: 'enrollmentdate',
    enrollmentOu: 'enrollmentouname',
    incidentDate: 'incidentdate',
    scheduledDate: 'scheduleddate',
    lastUpdated: 'lastupdated',
}

export const OU_NAME_HIERARCHY_HEADER = 'ounamehierarchy'

export const getHeadersMap = (
    visualization: CurrentVisualization
): Record<DimensionId, string> => {
    const { outputType, type } = visualization

    const map = { ...headersMap }

    if (type === 'PIVOT_TABLE') {
        map['ou'] = 'ou'
        map['enrollmentOu'] = outputType === 'EVENT' ? 'enrollmentou' : 'ou'
    } else if (outputType === 'ENROLLMENT') {
        map['enrollmentOu'] = 'ouname'
    }

    return map
}

/* The registration org unit header of an EVENT or ENROLLMENT line list. */
const REGISTRATION_OU_LINE_LIST_HEADER = 'registrationouname'

/* Static reverse of headersMap. The ENR `enrollmentOu → ouname` override
 * is not reversed here — bare `ouname` is ambiguous (stage event OU vs
 * enrollment OU) and is disambiguated by prefix presence + outputType. */
const reversedHeadersMap: Record<string, string> = {
    ...Object.entries(headersMap).reduce<Record<string, string>>(
        (acc, [appLocal, wire]) => {
            acc[wire] = appLocal
            return acc
        },
        {}
    ),
    [OU_NAME_HIERARCHY_HEADER]: 'ou',
}

/* The analytics API returns tracked entity attribute headers unprefixed, so
 * the layout is the only place that tells them apart from program indicators. */
const isTrackedEntityAttribute = (
    dimensionId: string,
    { columns = [], rows = [], filters = [] }: CurrentVisualization
): boolean =>
    [...columns, ...rows, ...filters].some(
        (dim) =>
            dim.dimension === dimensionId &&
            dim.dimensionType === 'PROGRAM_ATTRIBUTE'
    )

/* Wire response header → canonical app-local dimension ID (store key). */
export const analyticsHeaderToCanonicalDimensionId = (
    headerName: string,
    visualization: CurrentVisualization
): string => {
    const { outputType } = visualization

    const lastDotIndex = headerName.lastIndexOf('.')
    const prefix =
        lastDotIndex === -1
            ? undefined
            : headerName
                  .slice(0, lastDotIndex)
                  .replace(REPETITION_INDEX_PATTERN, '')
    const wireDim =
        lastDotIndex === -1 ? headerName : headerName.slice(lastDotIndex + 1)

    const appLocalDim = reversedHeadersMap[wireDim] ?? wireDim

    if (prefix) {
        return `${prefix}.${appLocalDim}`
    }

    const tetId = getTetId(visualization)

    if (tetId && isTrackedEntityAttribute(appLocalDim, visualization)) {
        return `${tetId}.${appLocalDim}`
    }

    if (outputType === 'TRACKED_ENTITY_INSTANCE') {
        if (tetId && appLocalDim === 'ou') {
            return `${tetId}.ou`
        }
        return appLocalDim
    }

    if (tetId && wireDim === REGISTRATION_OU_LINE_LIST_HEADER) {
        return `${tetId}.ou`
    }

    const programId = visualization.programDimensions?.[0]?.id

    if (outputType === 'ENROLLMENT' && appLocalDim === 'ou' && programId) {
        return `${programId}.enrollmentOu`
    }

    if (ENROLLMENT_SCOPED_DIMENSION_IDS.has(appLocalDim) && programId) {
        return `${programId}.${appLocalDim}`
    }

    return appLocalDim
}

/* Built-in dimension IDs sent in the analytics request `dimension=` param
 * as SCREAMING_SNAKE_CASE. Everything else (UIDs, `ou`) goes verbatim. */
const SCREAMING_SNAKE_REQUEST_DIMENSION_IDS: ReadonlySet<string> = new Set([
    'eventDate',
    'scheduledDate',
    'eventStatus',
    'enrollmentOu',
    'enrollmentDate',
    'incidentDate',
    'programStatus',
    'lastUpdated',
    'created',
    'completed',
])

const toRequestDimensionWireName = (dimensionId: string): string =>
    SCREAMING_SNAKE_REQUEST_DIMENSION_IDS.has(dimensionId)
        ? dimensionId.replaceAll(/[A-Z]/g, (c) => `_${c}`).toUpperCase()
        : dimensionId

type DimensionContext = {
    dimensionId: string
    programId?: string
    programStageId?: string
    repetitionIndex?: number
}

/* The registration org unit is the `ou` without a program or stage. */
const isRegistrationOu = ({
    dimensionId,
    programId,
    programStageId,
}: DimensionContext): boolean =>
    dimensionId === 'ou' && !programId && !programStageId

/* A line list shows the hierarchy only for the org unit its analytics endpoint
 * is built on: the event's, the enrollment's or the registration's. */
const supportsHierarchyHeader = (
    context: DimensionContext,
    outputType: OutputType
): boolean => {
    const { dimensionId, programStageId } = context

    switch (outputType) {
        case 'EVENT':
            return dimensionId === 'ou' && Boolean(programStageId)
        case 'ENROLLMENT':
            return dimensionId === 'enrollmentOu' && !programStageId
        case 'TRACKED_ENTITY_INSTANCE':
            return isRegistrationOu(context)
    }
}

const getRequestDimensionWireName = (
    context: DimensionContext,
    outputType: OutputType
): string => {
    const { dimensionId, programStageId } = context
    if (isRegistrationOu(context)) {
        return outputType === 'TRACKED_ENTITY_INSTANCE'
            ? 'ou'
            : 'REGISTRATION_OU'
    }
    if (
        dimensionId === 'enrollmentOu' &&
        !programStageId &&
        outputType === 'ENROLLMENT'
    ) {
        return 'ou'
    }
    return toRequestDimensionWireName(dimensionId)
}

/* Canonical dimension → analytics request `?dimension=` wire string. */
export const getAnalyticsRequestDimensionName = ({
    dimensionId,
    legendSetId,
    programId,
    programStageId,
    repetitionIndex,
    outputType,
}: DimensionContext & {
    outputType: OutputType
    legendSetId?: string
}): string => {
    const wireName = getRequestDimensionWireName(
        { dimensionId, programId, programStageId },
        outputType
    )

    let prefix: string | undefined

    if (programStageId) {
        prefix =
            repetitionIndex === undefined
                ? programStageId
                : `${programStageId}[${repetitionIndex}]`
    } else if (programId && outputType === 'TRACKED_ENTITY_INSTANCE') {
        prefix = programId
    }

    return [prefix, legendSetId ? `${wireName}-${legendSetId}` : wireName]
        .filter(Boolean)
        .join('.')
}

/* Canonical dimension → analytics request `?headers=` wire string, which
 * the engine echoes back as the response header `name`. Same prefix rules
 * as getAnalyticsRequestDimensionName; dim name comes from getHeadersMap. */
export const getAnalyticsRequestHeaderName = ({
    dimensionId,
    programId,
    programStageId,
    repetitionIndex,
    visualization,
}: DimensionContext & {
    visualization: CurrentVisualization
}): string => {
    const { outputType, showHierarchy, type } = visualization
    const showsHierarchy =
        type !== 'PIVOT_TABLE' &&
        showHierarchy &&
        supportsHierarchyHeader(
            { dimensionId, programId, programStageId },
            outputType
        )
    const wireDim = showsHierarchy
        ? OU_NAME_HIERARCHY_HEADER
        : (getHeadersMap(visualization)[dimensionId as DimensionId] ??
          dimensionId)

    if (programStageId) {
        return repetitionIndex === undefined
            ? `${programStageId}.${wireDim}`
            : `${programStageId}[${repetitionIndex}].${wireDim}`
    }

    if (
        outputType !== 'TRACKED_ENTITY_INSTANCE' &&
        isRegistrationOu({ dimensionId, programId, programStageId })
    ) {
        return visualization.type === 'PIVOT_TABLE'
            ? 'registrationou'
            : REGISTRATION_OU_LINE_LIST_HEADER
    }

    if (programId && outputType === 'TRACKED_ENTITY_INSTANCE') {
        return `${programId}.${wireDim}`
    }

    return wireDim
}

const getDimensionHeaderNames = (
    dim: DimensionRecord,
    visualization: CurrentVisualization
): string | string[] => {
    const baseArgs = {
        dimensionId: dim.dimension,
        programId: dim.program?.id,
        visualization,
    }
    const stageId = dim.programStage?.id

    if (dim.repetition?.indexes?.length && stageId) {
        return dim.repetition.indexes.map((index) =>
            getAnalyticsRequestHeaderName({
                ...baseArgs,
                programStageId: stageId,
                repetitionIndex: index,
            })
        )
    }
    return getAnalyticsRequestHeaderName({
        ...baseArgs,
        programStageId: stageId,
    })
}

/* One entry per line list column dimension; a repeated stage dimension gives
 * one header per repetition. */
export const getLineListHeaderNames = (
    visualization: CurrentVisualization
): (string | string[])[] =>
    [...(visualization.columns ?? []), ...(visualization.rows ?? [])]
        .filter((dim) => !DROPPED_LEGACY_DIMENSIONS.has(dim.dimension))
        .map((dim) => getDimensionHeaderNames(dim, visualization))

/**
 * Transforms a canonical CurrentVisualization into the shape needed for
 * analytics requests and rendering. Applies wire-to-app dimension transforms
 * (PROGRAM_DATA_ELEMENT → DATA_ELEMENT, strip dy/latitude/longitude) and
 * converts the completedOnly option into an eventStatus filter.
 *
 * Legacy normalisation (pe → time dim, orgUnitField, timeField, top-level
 * program/programStage) is NOT this function's concern — that's handled
 * upstream by normalizeApiSavedVisualization at load time.
 */
export const transformVisualizationForAnalyticsRequest = (
    visualization: CurrentVisualization
): CurrentVisualization => {
    const columns = toAppLocalDimensions(
        transformDimensions(visualization.columns ?? [])
    )
    const rows = toAppLocalDimensions(
        transformDimensions(visualization.rows ?? [])
    )
    const filters = toAppLocalDimensions(
        transformDimensions(visualization.filters ?? [])
    )

    if (visualization.completedOnly && visualization.outputType === 'EVENT') {
        filters.push({
            dimension: 'eventStatus',
            items: [{ id: 'COMPLETED' }],
        })
    }

    return {
        ...visualization,
        columns,
        rows,
        filters,
    }
}

/* A saved sortOrder of -1 means low to high and 1 high to low, the same as in
 * the Data Visualizer app. */
export const getAnalyticsSortOrder = (sortOrder: number): 'ASC' | 'DESC' =>
    sortOrder < 0 ? 'ASC' : 'DESC'

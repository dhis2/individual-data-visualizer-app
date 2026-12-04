import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import { getAggregatableDimensionFields, getIdNameFields } from '@modules/query'
import { isObject, isPopulatedString } from '@modules/utils/guards'
import type {
    CurrentUser,
    DataSourceFilter,
    DimensionType,
    SingleQuery,
} from '@types'

export type SingleQueryWithFilterParam = Omit<SingleQuery, 'params'> & {
    params: Omit<SingleQuery['params'], 'filter' | 'page'> & {
        filter: string[]
        page: number
    }
}

// Keeps the commas of an `in:[a,b]` value inside its filter
const splitOnCommasOutsideBrackets = (filter: string): string[] => {
    const params: string[] = []
    let bracketDepth = 0
    let paramStart = 0

    for (let index = 0; index < filter.length; index++) {
        const char = filter[index]
        if (char === '[') {
            bracketDepth++
        } else if (char === ']') {
            bracketDepth--
        } else if (char === ',' && bracketDepth === 0) {
            params.push(filter.slice(paramStart, index))
            paramStart = index + 1
        }
    }
    params.push(filter.slice(paramStart))

    return params
}

export const getFilterParamsFromBaseQuery = (
    baseQuery: SingleQuery | undefined
): string[] => {
    if (!(isObject(baseQuery?.params) && 'filter' in baseQuery.params)) {
        return []
    }

    if (typeof baseQuery.params.filter === 'string') {
        return splitOnCommasOutsideBrackets(baseQuery.params.filter).filter(
            (str) => str.length > 0
        )
    } else if (
        Array.isArray(baseQuery.params.filter) &&
        baseQuery.params.filter.every((str) => isPopulatedString(str))
    ) {
        return [...baseQuery.params.filter]
    } else {
        throw new Error('Invalid filter query params')
    }
}

const DIMENSION_TYPE_EQ_PREFIX = 'dimensionType:eq:'
const DIMENSION_TYPE_IN_PATTERN = /^dimensionType:in:\[(.*)\]$/

const parseDimensionTypeFilter = (param: string): DimensionType[] | null => {
    if (param.startsWith(DIMENSION_TYPE_EQ_PREFIX)) {
        return [param.slice(DIMENSION_TYPE_EQ_PREFIX.length) as DimensionType]
    }
    const inMatch = DIMENSION_TYPE_IN_PATTERN.exec(param)
    return inMatch ? (inMatch[1].split(',') as DimensionType[]) : null
}

export const getDimensionTypesFromBaseQuery = (
    baseQuery: SingleQuery | undefined
): DimensionType[] | null => {
    for (const param of getFilterParamsFromBaseQuery(baseQuery)) {
        const dimensionTypes = parseDimensionTypeFilter(param)
        if (dimensionTypes) {
            return dimensionTypes
        }
    }
    return null
}

const getDimensionTypeFilter = (
    dimensionTypes: readonly DimensionType[]
): string =>
    dimensionTypes.length === 1
        ? `dimensionType:eq:${dimensionTypes[0]}`
        : `dimensionType:in:[${dimensionTypes.join(',')}]`

/* A query for several types asks for the filtered type only, so every page
 * holds items of that type. */
const isNarrowedByFilter = (
    dimensionTypes: DimensionType[] | null,
    filter: DataSourceFilter | null
): filter is DataSourceFilter =>
    filter !== null &&
    dimensionTypes !== null &&
    dimensionTypes.length > 1 &&
    dimensionTypes.includes(filter)

export const getRequestedDimensionTypes = (
    baseQuery: SingleQuery | undefined,
    filter: DataSourceFilter | null
): DimensionType[] | null => {
    const dimensionTypes = getDimensionTypesFromBaseQuery(baseQuery)
    return isNarrowedByFilter(dimensionTypes, filter)
        ? [filter]
        : dimensionTypes
}

type BuildQueryConfig = {
    baseQuery: SingleQuery
    searchTerm: string
    page: number
    nameProp: CurrentUser['settings']['displayNameProperty']
    filter: DataSourceFilter | null
}

export const buildQuery = ({
    baseQuery,
    searchTerm,
    page,
    nameProp,
    filter,
}: BuildQueryConfig): SingleQueryWithFilterParam => {
    const query = { ...baseQuery }
    const requestedDimensionTypes = getRequestedDimensionTypes(query, filter)
    const params = {
        ...query.params,
        filter: getFilterParamsFromBaseQuery(query).map((param) =>
            requestedDimensionTypes && parseDimensionTypeFilter(param)
                ? getDimensionTypeFilter(requestedDimensionTypes)
                : param
        ),
        page,
    }

    /* The backend splits a lone `filter` value on its commas, which breaks an
     * `in:[a,b]` filter. Sent twice, each value is kept whole. */
    if (requestedDimensionTypes && requestedDimensionTypes.length > 1) {
        params.filter.push(getDimensionTypeFilter(requestedDimensionTypes))
    }

    if (searchTerm) {
        params.filter.push(`${nameProp}:ilike:${searchTerm}`)
    }

    return {
        ...query,
        params,
    }
}

type SharedParamsConfig = {
    nameProp: CurrentUser['settings']['displayNameProperty']
    dimensionTypes: readonly DimensionType[]
}

const createSharedParams = ({
    nameProp,
    dimensionTypes,
}: SharedParamsConfig) => ({
    pageSize: 10,
    order: `${nameProp}:asc`,
    paging: true,
    filter: getDimensionTypeFilter(dimensionTypes),
})

const getDataItemFields = (
    nameProp: CurrentUser['settings']['displayNameProperty']
) => `${getAggregatableDimensionFields(nameProp)},dimensionType,optionSet`

/**
 * Create query for program indicators
 */
export const getEnrollmentProgramIndicatorQuery = (
    programId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => ({
    resource: 'analytics/enrollments/query/dimensions',
    params: {
        ...createSharedParams({
            nameProp,
            dimensionTypes: ['PROGRAM_INDICATOR'],
        }),
        fields: getDataItemFields(nameProp),
        programId,
    },
})

export const getEventProgramIndicatorQuery = (
    programId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => ({
    resource: 'analytics/events/query/dimensions',
    params: {
        ...createSharedParams({
            nameProp,
            dimensionTypes: ['PROGRAM_INDICATOR'],
        }),
        fields: getDataItemFields(nameProp),
        programId,
    },
})

/**
 * Create query for program attributes (tracked entity attributes)
 */
export const getProgramAttributeQuery = (
    programId: string,
    trackedEntityTypeId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => ({
    resource: 'analytics/trackedEntities/query/dimensions',
    params: {
        ...createSharedParams({
            nameProp,
            dimensionTypes: ['PROGRAM_ATTRIBUTE'],
        }),
        fields: getDataItemFields(nameProp),
        trackedEntityType: trackedEntityTypeId,
        program: programId,
    },
})

export const getStageDimensionsQueryTemplate = (
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => ({
    resource: 'analytics/events/query/dimensions',
    params: {
        ...createSharedParams({
            nameProp,
            dimensionTypes: STAGE_DIMENSION_TYPES,
        }),
        fields: getDataItemFields(nameProp),
    },
})

export const getStageDimensionsQuery = (
    programStageId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => {
    const template = getStageDimensionsQueryTemplate(nameProp)
    return {
        ...template,
        params: {
            ...template.params,
            programStageId,
        },
    }
}

/**
 * Create query for other dimensions (organisation unit group sets)
 */
export const getOtherDimensionsQuery = (
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => ({
    resource: 'dimensions',
    params: {
        ...createSharedParams({
            nameProp,
            dimensionTypes: ['ORGANISATION_UNIT_GROUP_SET'],
        }),
        fields: `${getIdNameFields(nameProp)},dimensionType`,
    },
})

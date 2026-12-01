import { getAggregatableDimensionFields, getIdNameFields } from '@modules/query'
import { isObject, isPopulatedString } from '@modules/utils/guards'
import type { CurrentUser, SingleQuery } from '@types'

export type SingleQueryWithFilterParam = Omit<SingleQuery, 'params'> & {
    params: Omit<SingleQuery['params'], 'filter' | 'page'> & {
        filter: string[]
        page: number
    }
}

export const getFilterParamsFromBaseQuery = (
    baseQuery: SingleQuery | undefined
): string[] => {
    if (!(isObject(baseQuery?.params) && 'filter' in baseQuery.params)) {
        return []
    }

    if (typeof baseQuery.params.filter === 'string') {
        return baseQuery.params.filter
            .split(',')
            .filter((str) => str.length > 0)
    } else if (
        Array.isArray(baseQuery.params.filter) &&
        baseQuery.params.filter.every((str) => isPopulatedString(str))
    ) {
        return [...baseQuery.params.filter]
    } else {
        throw new Error('Invalid filter query params')
    }
}

type BuildQueryConfig = {
    baseQuery: SingleQuery
    searchTerm: string
    page: number
    nameProp: CurrentUser['settings']['displayNameProperty']
}

export const buildQuery = ({
    baseQuery,
    searchTerm,
    page,
    nameProp,
}: BuildQueryConfig): SingleQueryWithFilterParam => {
    const query = { ...baseQuery }
    const params = {
        ...query.params,
        filter: getFilterParamsFromBaseQuery(query),
        page,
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
    dimensionType: string
}

const createSharedParams = ({
    nameProp,
    dimensionType,
}: SharedParamsConfig) => ({
    pageSize: 10,
    order: `${nameProp}:asc`,
    paging: true,
    filter: `dimensionType:eq:${dimensionType}`,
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
        ...createSharedParams({ nameProp, dimensionType: 'PROGRAM_INDICATOR' }),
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
        ...createSharedParams({ nameProp, dimensionType: 'PROGRAM_INDICATOR' }),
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
        ...createSharedParams({ nameProp, dimensionType: 'PROGRAM_ATTRIBUTE' }),
        fields: getDataItemFields(nameProp),
        trackedEntityType: trackedEntityTypeId,
        program: programId,
    },
})

/**
 * Create query for data elements without program stage ID (template)
 */
export const getDataElementQueryTemplate = (
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => ({
    resource: 'analytics/events/query/dimensions',
    params: {
        ...createSharedParams({ nameProp, dimensionType: 'DATA_ELEMENT' }),
        fields: getDataItemFields(nameProp),
    },
})

/**
 * Create query for data elements (event data)
 */
export const getDataElementQuery = (
    programStageId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): SingleQuery => {
    const template = getDataElementQueryTemplate(nameProp)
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
            dimensionType: 'ORGANISATION_UNIT_GROUP_SET',
        }),
        fields: `${getIdNameFields(nameProp)},dimensionType`,
    },
})

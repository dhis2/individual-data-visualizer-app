import { getAggregatableDimensionFields, getIdNameFields } from '@modules/query'
import type {
    CurrentUser,
    DataSourceFilter,
    DimensionType,
    SingleQuery,
} from '@types'
import { isFetchEnabledByFilter } from './filter-helpers'

/* `paging: true` lists are searched, filtered and paged by the server.
 * `paging: false` lists are fetched once and searched, filtered and shown
 * 10 at a time on the client. */
export type DimensionListBaseQuery = Omit<SingleQuery, 'params'> & {
    params: SingleQuery['params'] & {
        paging: boolean
        filter?: never
        page?: never
    }
}

export type SingleQueryWithFilterParam = Omit<SingleQuery, 'params'> & {
    params: Omit<SingleQuery['params'], 'filter' | 'page'> & {
        filter: string[]
    }
}

export type DimensionListRequest = {
    query: SingleQuery
    /* A search, or a filter that leaves out some of the list's types */
    isNarrowed: boolean
}

export const DIMENSION_LIST_PAGE_SIZE = 10

export const isFetchedOnceQuery = (
    baseQuery: DimensionListBaseQuery | undefined
): boolean => baseQuery?.params.paging === false

const getDimensionTypeFilter = (
    dimensionTypes: readonly DimensionType[]
): string =>
    dimensionTypes.length === 1
        ? `dimensionType:eq:${dimensionTypes[0]}`
        : `dimensionType:in:[${dimensionTypes.join(',')}]`

/* A list of several types asks for the filtered type only, so every page
 * holds items of that type. */
export const getRequestedDimensionTypes = (
    dimensionTypes: readonly DimensionType[] | undefined,
    filter: DataSourceFilter | null
): readonly DimensionType[] | undefined =>
    filter !== null &&
    dimensionTypes !== undefined &&
    dimensionTypes.length > 1 &&
    dimensionTypes.includes(filter)
        ? [filter]
        : dimensionTypes

const getDimensionTypeFilterParams = (
    dimensionTypes: readonly DimensionType[] | undefined
): string[] => {
    if (!dimensionTypes) {
        return []
    }
    const dimensionTypeFilter = getDimensionTypeFilter(dimensionTypes)
    /* The backend splits a lone `filter` value on its commas, which breaks an
     * `in:[a,b]` filter. Sent twice, each value is kept whole. */
    return dimensionTypes.length > 1
        ? [dimensionTypeFilter, dimensionTypeFilter]
        : [dimensionTypeFilter]
}

type BuildQueryConfig = {
    baseQuery: DimensionListBaseQuery
    dimensionTypes?: readonly DimensionType[]
    searchTerm: string
    nameProp: CurrentUser['settings']['displayNameProperty']
}

export const buildQuery = ({
    baseQuery,
    dimensionTypes,
    searchTerm,
    nameProp,
}: BuildQueryConfig): SingleQueryWithFilterParam => {
    const filterParams = getDimensionTypeFilterParams(dimensionTypes)

    if (searchTerm) {
        filterParams.push(`${nameProp}:ilike:${searchTerm}`)
    }

    return {
        ...baseQuery,
        params: { ...baseQuery.params, filter: filterParams },
    }
}

type GetDimensionListRequestConfig = {
    baseQuery?: DimensionListBaseQuery
    dimensionTypes?: readonly DimensionType[]
    searchTerm: string
    filter: DataSourceFilter | null
    nameProp: CurrentUser['settings']['displayNameProperty']
}

/* A list fetched once always sends its base query, so the request does not
 * change with the search or the filter. A paged list has nothing to fetch
 * for a filter outside its types. */
export const getDimensionListRequest = ({
    baseQuery,
    dimensionTypes,
    searchTerm,
    filter,
    nameProp,
}: GetDimensionListRequestConfig): DimensionListRequest | null => {
    if (!baseQuery) {
        return null
    }
    if (isFetchedOnceQuery(baseQuery)) {
        return { query: baseQuery, isNarrowed: false }
    }
    if (!isFetchEnabledByFilter(dimensionTypes, filter)) {
        return null
    }
    const requestedDimensionTypes = getRequestedDimensionTypes(
        dimensionTypes,
        filter
    )
    return {
        query: buildQuery({
            baseQuery,
            dimensionTypes: requestedDimensionTypes,
            searchTerm,
            nameProp,
        }),
        isNarrowed:
            searchTerm !== '' ||
            requestedDimensionTypes?.length !== dimensionTypes?.length,
    }
}

const createSharedParams = (
    nameProp: CurrentUser['settings']['displayNameProperty']
) => ({
    pageSize: DIMENSION_LIST_PAGE_SIZE,
    order: `${nameProp}:asc`,
    paging: true,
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
): DimensionListBaseQuery => ({
    resource: 'analytics/enrollments/query/dimensions',
    params: {
        ...createSharedParams(nameProp),
        fields: getDataItemFields(nameProp),
        programId,
    },
})

export const getEventProgramIndicatorQuery = (
    programId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): DimensionListBaseQuery => ({
    resource: 'analytics/events/query/dimensions',
    params: {
        ...createSharedParams(nameProp),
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
): DimensionListBaseQuery => ({
    resource: 'analytics/trackedEntities/query/dimensions',
    params: {
        ...createSharedParams(nameProp),
        fields: getDataItemFields(nameProp),
        trackedEntityType: trackedEntityTypeId,
        program: programId,
    },
})

export const getStageDimensionsQuery = (
    programStageId: string,
    nameProp: CurrentUser['settings']['displayNameProperty']
): DimensionListBaseQuery => ({
    resource: 'analytics/events/query/dimensions',
    params: {
        ...createSharedParams(nameProp),
        fields: getDataItemFields(nameProp),
        programStageId,
    },
})

/**
 * Create query for other dimensions (organisation unit group sets)
 */
export const getOtherDimensionsQuery = (
    nameProp: CurrentUser['settings']['displayNameProperty']
): DimensionListBaseQuery => ({
    resource: 'dimensions',
    params: {
        ...createSharedParams(nameProp),
        fields: `${getIdNameFields(nameProp)},dimensionType`,
    },
})

import { getAggregatableDimensionFields, getIdNameFields } from '@modules/query'
import type {
    CurrentUser,
    DataSourceFilter,
    DimensionType,
    SingleQuery,
} from '@types'
import { isFetchEnabledByFilter } from './filter-helpers'

type DimensionListBaseQuery<Paging extends boolean> = Omit<
    SingleQuery,
    'params'
> & {
    params: SingleQuery['params'] & {
        paging: Paging
        filter?: never
        page?: never
    }
}

/* Searched, filtered and paged by the server */
export type PagedBaseQuery = DimensionListBaseQuery<true>
/* Fetched once, then searched, filtered and shown 10 at a time on the client */
export type FetchedOnceBaseQuery = DimensionListBaseQuery<false>

export type SingleQueryWithFilterParam = Omit<SingleQuery, 'params'> & {
    params: Omit<SingleQuery['params'], 'filter' | 'page'> & {
        filter: string[]
    }
}

export const DIMENSION_LIST_PAGE_SIZE = 10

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
    baseQuery: PagedBaseQuery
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
    baseQuery: PagedBaseQuery
    dimensionTypes?: readonly DimensionType[]
    searchTerm: string
    filter: DataSourceFilter | null
    nameProp: CurrentUser['settings']['displayNameProperty']
}

/* A paged list has nothing to fetch for a filter outside its types. */
export const getDimensionListRequest = ({
    baseQuery,
    dimensionTypes,
    searchTerm,
    filter,
    nameProp,
}: GetDimensionListRequestConfig): SingleQuery | null => {
    if (!isFetchEnabledByFilter(dimensionTypes, filter)) {
        return null
    }
    return buildQuery({
        baseQuery,
        dimensionTypes: getRequestedDimensionTypes(dimensionTypes, filter),
        searchTerm,
        nameProp,
    })
}

type IsDimensionListNarrowedConfig = {
    baseQuery: PagedBaseQuery | FetchedOnceBaseQuery
    dimensionTypes?: readonly DimensionType[]
    searchTerm: string
    filter: DataSourceFilter | null
}

/* Whether the server is asked for less than the whole list: a paged list is
 * searched and filtered by the server, a list fetched once on the client. */
export const isDimensionListNarrowed = ({
    baseQuery,
    dimensionTypes,
    searchTerm,
    filter,
}: IsDimensionListNarrowedConfig): boolean =>
    baseQuery.params.paging &&
    (searchTerm !== '' ||
        getRequestedDimensionTypes(dimensionTypes, filter)?.length !==
            dimensionTypes?.length)

const createSharedParams = (
    nameProp: CurrentUser['settings']['displayNameProperty']
) => ({
    pageSize: DIMENSION_LIST_PAGE_SIZE,
    order: `${nameProp}:asc`,
    paging: true as const,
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
): PagedBaseQuery => ({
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
): PagedBaseQuery => ({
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
): PagedBaseQuery => ({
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
): PagedBaseQuery => ({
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
): PagedBaseQuery => ({
    resource: 'dimensions',
    params: {
        ...createSharedParams(nameProp),
        fields: `${getIdNameFields(nameProp)},dimensionType`,
    },
})

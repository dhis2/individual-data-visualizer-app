import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import { describe, it, expect } from 'vitest'
import {
    buildQuery,
    getDimensionListRequest,
    getRequestedDimensionTypes,
    isDimensionListNarrowed,
    getEnrollmentProgramIndicatorQuery,
    getEventProgramIndicatorQuery,
    getProgramAttributeQuery,
    getStageDimensionsQuery,
    getOtherDimensionsQuery,
    type FetchedOnceBaseQuery,
    type PagedBaseQuery,
} from '../query-helpers'

describe('getRequestedDimensionTypes', () => {
    it('requests every listed type without a filter', () => {
        expect(getRequestedDimensionTypes(STAGE_DIMENSION_TYPES, null)).toEqual(
            ['DATA_ELEMENT', 'CATEGORY', 'CATEGORY_OPTION_GROUP_SET']
        )
    })

    it('requests only the filtered type when it is one of the listed types', () => {
        expect(
            getRequestedDimensionTypes(STAGE_DIMENSION_TYPES, 'CATEGORY')
        ).toEqual(['CATEGORY'])
    })

    it('requests every listed type when the filter is not one of them', () => {
        expect(
            getRequestedDimensionTypes(
                STAGE_DIMENSION_TYPES,
                'PROGRAM_INDICATOR'
            )
        ).toEqual(['DATA_ELEMENT', 'CATEGORY', 'CATEGORY_OPTION_GROUP_SET'])
    })

    it('requests no types when the list has none', () => {
        expect(
            getRequestedDimensionTypes(undefined, 'CATEGORY')
        ).toBeUndefined()
    })
})

describe('getDimensionListRequest', () => {
    const pagedQuery: PagedBaseQuery = {
        resource: 'analytics/events/query/dimensions',
        params: { paging: true },
    }
    const getRequest = (
        config: Partial<Parameters<typeof getDimensionListRequest>[0]>
    ) =>
        getDimensionListRequest({
            baseQuery: pagedQuery,
            dimensionTypes: STAGE_DIMENSION_TYPES,
            searchTerm: '',
            filter: null,
            nameProp: 'displayName',
            ...config,
        })

    it('has nothing to fetch for a filter outside the types of a paged list', () => {
        expect(getRequest({ filter: 'PROGRAM_INDICATOR' })).toBeNull()
    })

    it('asks a paged list for every type without search or filter', () => {
        expect(getRequest({})?.params?.filter).toEqual([
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
        ])
    })

    it('asks only for the filtered type', () => {
        expect(getRequest({ filter: 'CATEGORY' })?.params?.filter).toEqual([
            'dimensionType:eq:CATEGORY',
        ])
    })
})

describe('isDimensionListNarrowed', () => {
    const pagedQuery: PagedBaseQuery = {
        resource: 'analytics/events/query/dimensions',
        params: { paging: true },
    }
    const fetchedOnceQuery: FetchedOnceBaseQuery = {
        resource: 'trackedEntityTypes',
        id: 'tet-1',
        params: { paging: false },
    }
    const isNarrowed = (
        config: Partial<Parameters<typeof isDimensionListNarrowed>[0]>
    ) =>
        isDimensionListNarrowed({
            baseQuery: pagedQuery,
            dimensionTypes: STAGE_DIMENSION_TYPES,
            searchTerm: '',
            filter: null,
            ...config,
        })

    it('is not narrowed without search or filter', () => {
        expect(isNarrowed({})).toBe(false)
    })

    it('is narrowed by a search', () => {
        expect(isNarrowed({ searchTerm: 'malaria' })).toBe(true)
    })

    it('is narrowed by a filter that leaves out some types of the list', () => {
        expect(isNarrowed({ filter: 'CATEGORY' })).toBe(true)
    })

    it('is not narrowed by a filter for the only type of the list', () => {
        expect(
            isNarrowed({
                dimensionTypes: ['DATA_ELEMENT'],
                filter: 'DATA_ELEMENT',
            })
        ).toBe(false)
    })

    it('is never narrowed for a list fetched once, which is searched and filtered on the client', () => {
        expect(
            isNarrowed({
                baseQuery: fetchedOnceQuery,
                searchTerm: 'name',
                filter: 'PROGRAM_ATTRIBUTE',
            })
        ).toBe(false)
    })
})

describe('buildQuery', () => {
    const baseQuery: PagedBaseQuery = {
        resource: 'dimensions',
        params: { paging: true },
    }

    it('adds the type filter and keeps the base query params', () => {
        const result = buildQuery({
            baseQuery,
            dimensionTypes: ['DATA_ELEMENT'],
            searchTerm: '',
            nameProp: 'displayName',
        })
        expect(result).toEqual({
            resource: 'dimensions',
            params: {
                paging: true,
                filter: ['dimensionType:eq:DATA_ELEMENT'],
            },
        })
    })

    it("searches on the user's display property", () => {
        const result = buildQuery({
            baseQuery,
            dimensionTypes: ['DATA_ELEMENT'],
            searchTerm: 'sec zone',
            nameProp: 'displayShortName',
        })
        expect(result.params.filter).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'displayShortName:ilike:sec zone',
        ])
    })

    it('sends no dimension type filter for a list without types', () => {
        const result = buildQuery({
            baseQuery: { resource: 'dimensions', params: { paging: true } },
            searchTerm: 'age',
            nameProp: 'displayName',
        })
        expect(result.params.filter).toEqual(['displayName:ilike:age'])
    })

    it('does not change the base query', () => {
        const originalBaseQuery = {
            ...baseQuery,
            params: { ...baseQuery.params },
        }
        buildQuery({
            baseQuery,
            dimensionTypes: ['DATA_ELEMENT'],
            searchTerm: 'test',
            nameProp: 'displayName',
        })
        expect(baseQuery).toEqual(originalBaseQuery)
    })

    it('sends a filter for several types twice', () => {
        const result = buildQuery({
            baseQuery,
            dimensionTypes: STAGE_DIMENSION_TYPES,
            searchTerm: 'malaria',
            nameProp: 'displayName',
        })
        expect(result.params.filter).toEqual([
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
            'displayName:ilike:malaria',
        ])
    })
})

describe('dimension query helpers', () => {
    describe('getEnrollmentProgramIndicatorQuery', () => {
        it('uses the enrollments endpoint', () => {
            const result = getEnrollmentProgramIndicatorQuery(
                'program-123',
                'displayName'
            )

            expect(result.resource).toBe(
                'analytics/enrollments/query/dimensions'
            )
            expect(result.params?.programId).toBe('program-123')
        })
    })

    describe('getEventProgramIndicatorQuery', () => {
        it('uses the events endpoint', () => {
            const result = getEventProgramIndicatorQuery(
                'program-123',
                'displayName'
            )

            expect(result.resource).toBe('analytics/events/query/dimensions')
            expect(result.params?.programId).toBe('program-123')
        })
    })

    describe('getProgramAttributeQuery', () => {
        it('creates program attribute query with displayName', () => {
            const result = getProgramAttributeQuery(
                'program-123',
                'tet-456',
                'displayName'
            )

            expect(result).toMatchInlineSnapshot(`
              {
                "params": {
                  "fields": "id,displayName~rename(name),valueType,aggregationType,dimensionType,optionSet",
                  "order": "displayName:asc",
                  "pageSize": 10,
                  "paging": true,
                  "program": "program-123",
                  "trackedEntityType": "tet-456",
                },
                "resource": "analytics/trackedEntities/query/dimensions",
              }
            `)
        })
    })

    describe('getStageDimensionsQuery', () => {
        it('creates the stage dimensions query with displayName', () => {
            const result = getStageDimensionsQuery('stage-789', 'displayName')

            expect(result).toMatchInlineSnapshot(`
              {
                "params": {
                  "fields": "id,displayName~rename(name),valueType,aggregationType,dimensionType,optionSet",
                  "order": "displayName:asc",
                  "pageSize": 10,
                  "paging": true,
                  "programStageId": "stage-789",
                },
                "resource": "analytics/events/query/dimensions",
              }
            `)
        })
    })

    describe('getOtherDimensionsQuery', () => {
        it('creates other dimensions query with displayShortName', () => {
            const result = getOtherDimensionsQuery('displayShortName')

            expect(result).toMatchInlineSnapshot(`
              {
                "params": {
                  "fields": "id,displayShortName~rename(name),dimensionType",
                  "order": "displayShortName:asc",
                  "pageSize": 10,
                  "paging": true,
                },
                "resource": "dimensions",
              }
            `)
        })
    })
})

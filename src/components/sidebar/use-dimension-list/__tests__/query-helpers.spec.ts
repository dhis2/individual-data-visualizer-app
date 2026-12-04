import type { SingleQuery } from '@types'
import { describe, it, expect } from 'vitest'
import {
    buildQuery,
    getDimensionTypesFromBaseQuery,
    getFilterParamsFromBaseQuery,
    getRequestedDimensionTypes,
    getEnrollmentProgramIndicatorQuery,
    getEventProgramIndicatorQuery,
    getProgramAttributeQuery,
    getStageDimensionsQuery,
    getStageDimensionsQueryTemplate,
    getOtherDimensionsQuery,
} from '../query-helpers'

describe('getFilterParamsFromBaseQuery', () => {
    it('returns empty array for undefined baseQuery', () => {
        const result = getFilterParamsFromBaseQuery(undefined)
        expect(result).toEqual([])
    })

    it('returns empty array for baseQuery without params', () => {
        const baseQuery = { resource: 'dimensions' } as SingleQuery
        const result = getFilterParamsFromBaseQuery(baseQuery)
        expect(result).toEqual([])
    })

    it('returns empty array for baseQuery without filter param', () => {
        const baseQuery = {
            resource: 'dimensions',
            params: { page: 1 },
        } as SingleQuery
        const result = getFilterParamsFromBaseQuery(baseQuery)
        expect(result).toEqual([])
    })

    it('handles filter as empty string', () => {
        const baseQuery = {
            resource: 'dimensions',
            params: { filter: '' },
        } as SingleQuery
        const result = getFilterParamsFromBaseQuery(baseQuery)
        expect(result).toEqual([])
    })

    it('splits comma-separated string filter', () => {
        const baseQuery = {
            resource: 'dimensions',
            params: {
                filter: 'dimensionType:eq:DATA_ELEMENT,dimensionItemType:eq:INDICATOR',
            },
        } as SingleQuery
        const result = getFilterParamsFromBaseQuery(baseQuery)
        expect(result).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'dimensionItemType:eq:INDICATOR',
        ])
    })

    it('keeps the commas of an in: list inside its filter', () => {
        const baseQuery: SingleQuery = {
            resource: 'dimensions',
            params: {
                filter: 'dimensionType:in:[DATA_ELEMENT,CATEGORY],displayName:ilike:a',
            },
        }
        expect(getFilterParamsFromBaseQuery(baseQuery)).toEqual([
            'dimensionType:in:[DATA_ELEMENT,CATEGORY]',
            'displayName:ilike:a',
        ])
    })

    it('copies array filter', () => {
        const baseQuery = {
            resource: 'dimensions',
            params: {
                filter: [
                    'dimensionType:eq:DATA_ELEMENT',
                    'dimensionItemType:eq:INDICATOR',
                ],
            },
        } as SingleQuery
        const result = getFilterParamsFromBaseQuery(baseQuery)
        expect(result).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'dimensionItemType:eq:INDICATOR',
        ])
        // Ensure it's a copy, not the same reference
        expect(result).not.toBe(baseQuery.params!.filter)
    })

    it('throws on invalid filter format', () => {
        const baseQuery = {
            resource: 'dimensions',
            params: { filter: 123 },
        } as unknown as SingleQuery
        expect(() => getFilterParamsFromBaseQuery(baseQuery)).toThrow(
            'Invalid filter query params'
        )
    })

    it('throws on array with non-string items', () => {
        const baseQuery = {
            resource: 'dimensions',
            params: { filter: ['valid', 123] },
        } as unknown as SingleQuery
        expect(() => getFilterParamsFromBaseQuery(baseQuery)).toThrow(
            'Invalid filter query params'
        )
    })
})

describe('getDimensionTypesFromBaseQuery', () => {
    it('returns null when the query has no dimension type filter', () => {
        const baseQuery: SingleQuery = {
            resource: 'dimensions',
            params: { filter: 'displayName:ilike:a' },
        }
        expect(getDimensionTypesFromBaseQuery(baseQuery)).toBeNull()
    })

    it('reads a single type from an eq: filter', () => {
        expect(
            getDimensionTypesFromBaseQuery(
                getProgramAttributeQuery('program-1', 'tet-1', 'displayName')
            )
        ).toEqual(['PROGRAM_ATTRIBUTE'])
    })

    it('reads every type from an in: filter', () => {
        expect(
            getDimensionTypesFromBaseQuery(
                getStageDimensionsQuery('stage-1', 'displayName')
            )
        ).toEqual(['DATA_ELEMENT', 'CATEGORY', 'CATEGORY_OPTION_GROUP_SET'])
    })
})

describe('getRequestedDimensionTypes', () => {
    const stageQuery = getStageDimensionsQuery('stage-1', 'displayName')

    it('requests every listed type without a filter', () => {
        expect(getRequestedDimensionTypes(stageQuery, null)).toEqual([
            'DATA_ELEMENT',
            'CATEGORY',
            'CATEGORY_OPTION_GROUP_SET',
        ])
    })

    it('requests only the filtered type when it is one of the listed types', () => {
        expect(getRequestedDimensionTypes(stageQuery, 'CATEGORY')).toEqual([
            'CATEGORY',
        ])
    })

    it('requests every listed type when the filter is not one of them', () => {
        expect(
            getRequestedDimensionTypes(stageQuery, 'PROGRAM_INDICATOR')
        ).toEqual(['DATA_ELEMENT', 'CATEGORY', 'CATEGORY_OPTION_GROUP_SET'])
    })
})

describe('buildQuery', () => {
    const baseQuery: SingleQuery = {
        resource: 'dimensions',
        params: {
            filter: ['dimensionType:eq:DATA_ELEMENT'],
        },
    }

    it('builds query with page number', () => {
        const result = buildQuery({
            baseQuery,
            searchTerm: '',
            page: 1,
            nameProp: 'displayName',
            filter: null,
        })
        expect(result.params.page).toBe(1)
        expect(result.resource).toBe('dimensions')
        expect(result.params.filter).toEqual(['dimensionType:eq:DATA_ELEMENT'])
    })

    it('adds search term to filter', () => {
        const result = buildQuery({
            baseQuery,
            searchTerm: 'test',
            page: 1,
            nameProp: 'displayName',
            filter: null,
        })
        expect(result.params.filter).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'displayName:ilike:test',
        ])
    })

    it('preserves existing filters when adding search term', () => {
        const baseQueryWithMultipleFilters: SingleQuery = {
            resource: 'dimensions',
            params: {
                filter: ['dimensionType:eq:DATA_ELEMENT', 'valueType:eq:TEXT'],
            },
        }
        const result = buildQuery({
            baseQuery: baseQueryWithMultipleFilters,
            searchTerm: 'search',
            page: 2,
            nameProp: 'displayName',
            filter: null,
        })
        expect(result.params.filter).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'valueType:eq:TEXT',
            'displayName:ilike:search',
        ])
    })

    it('handles query without params', () => {
        const baseQueryWithoutParams: SingleQuery = {
            resource: 'dimensions',
        }
        const result = buildQuery({
            baseQuery: baseQueryWithoutParams,
            searchTerm: '',
            page: 1,
            nameProp: 'displayName',
            filter: null,
        })
        expect(result.params.page).toBe(1)
        expect(result.params.filter).toEqual([])
    })

    it('does not mutate input baseQuery', () => {
        const filter = baseQuery.params?.filter
        if (!filter) {
            throw new Error('Expected filter to be defined')
        }
        const originalFilter = Array.isArray(filter) ? [...filter] : [filter]
        const result = buildQuery({
            baseQuery,
            searchTerm: 'test',
            page: 1,
            nameProp: 'displayName',
            filter: null,
        })
        // Original should remain unchanged
        expect(baseQuery.params?.filter).toEqual(originalFilter)
        // Result should have added search term
        expect(result.params.filter).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'displayName:ilike:test',
        ])
    })

    it("searches on the user's display property", () => {
        const result = buildQuery({
            baseQuery,
            searchTerm: 'sec zone',
            page: 1,
            nameProp: 'displayShortName',
            filter: null,
        })
        expect(result.params.filter).toEqual([
            'dimensionType:eq:DATA_ELEMENT',
            'displayShortName:ilike:sec zone',
        ])
    })

    it('handles empty search term', () => {
        const result = buildQuery({
            baseQuery,
            searchTerm: '',
            page: 1,
            nameProp: 'displayName',
            filter: null,
        })
        expect(result.params.filter).toEqual(['dimensionType:eq:DATA_ELEMENT'])
    })

    it('asks only for the filtered type when the query lists several types', () => {
        const result = buildQuery({
            baseQuery: getStageDimensionsQuery('stage-1', 'displayName'),
            searchTerm: 'malaria',
            page: 2,
            nameProp: 'displayName',
            filter: 'CATEGORY_OPTION_GROUP_SET',
        })
        expect(result.params.filter).toEqual([
            'dimensionType:eq:CATEGORY_OPTION_GROUP_SET',
            'displayName:ilike:malaria',
        ])
    })

    it('asks for every listed type, twice, when the filter is not one of them', () => {
        const result = buildQuery({
            baseQuery: getStageDimensionsQuery('stage-1', 'displayName'),
            searchTerm: '',
            page: 1,
            nameProp: 'displayName',
            filter: 'PROGRAM_INDICATOR',
        })
        expect(result.params.filter).toEqual([
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
            'dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]',
        ])
    })

    it('sends a filter for several types twice, also with a search term', () => {
        const result = buildQuery({
            baseQuery: getStageDimensionsQuery('stage-1', 'displayName'),
            searchTerm: 'malaria',
            page: 1,
            nameProp: 'displayName',
            filter: null,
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
            expect(result.params?.filter).toBe(
                'dimensionType:eq:PROGRAM_INDICATOR'
            )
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
            expect(result.params?.filter).toBe(
                'dimensionType:eq:PROGRAM_INDICATOR'
            )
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
                  "filter": "dimensionType:eq:PROGRAM_ATTRIBUTE",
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
                  "filter": "dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]",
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

    describe('getStageDimensionsQueryTemplate', () => {
        it('creates the stage dimensions query template without programStageId', () => {
            const result = getStageDimensionsQueryTemplate('displayName')

            expect(result).toMatchInlineSnapshot(`
              {
                "params": {
                  "fields": "id,displayName~rename(name),valueType,aggregationType,dimensionType,optionSet",
                  "filter": "dimensionType:in:[DATA_ELEMENT,CATEGORY,CATEGORY_OPTION_GROUP_SET]",
                  "order": "displayName:asc",
                  "pageSize": 10,
                  "paging": true,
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
                  "filter": "dimensionType:eq:ORGANISATION_UNIT_GROUP_SET",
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

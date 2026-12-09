import { toDimensionListPage } from '@modules/dimension/list-page'
import type { SingleQuery } from '@types'
import { describe, it, expect } from 'vitest'

const dimensionsQuery: SingleQuery = { resource: 'dimensions', params: {} }
const stageQuery: SingleQuery = {
    resource: 'analytics/events/query/dimensions',
    params: { programStageId: 'stage-1' },
}
const programAttributeQuery: SingleQuery = {
    resource: 'analytics/trackedEntities/query/dimensions',
    params: { trackedEntityType: 'tet1', program: 'program-1' },
}
const trackedEntityTypeQuery: SingleQuery = {
    resource: 'trackedEntityTypes',
    id: 'tet1',
    params: { paging: false },
}

const dataElement = {
    id: 'de-1',
    name: 'Test result',
    dimensionType: 'DATA_ELEMENT',
    dimensionItemType: 'DATA_ELEMENT',
    valueType: 'TEXT',
}

const createResponse = (
    dimensions: unknown,
    pager: object = { page: 1, pageCount: 1, pageSize: 10, total: 1 }
) => ({ dimensions, pager })

describe('toDimensionListPage', () => {
    describe('a page of the dimensions endpoints', () => {
        it('returns the dimensions and the next page', () => {
            const page = toDimensionListPage(
                createResponse([dataElement], {
                    page: 1,
                    pageCount: 3,
                    pageSize: 10,
                    total: 25,
                }),
                dimensionsQuery
            )

            expect(page).toEqual({ dimensions: [dataElement], nextPage: 2 })
        })

        it('has no next page on the last page', () => {
            const page = toDimensionListPage(
                createResponse([dataElement], {
                    page: 3,
                    pageCount: 3,
                    pageSize: 10,
                    total: 25,
                }),
                dimensionsQuery
            )

            expect(page.nextPage).toBeUndefined()
        })

        it('handles an empty page', () => {
            expect(
                toDimensionListPage(
                    createResponse([], {
                        page: 1,
                        pageCount: 1,
                        pageSize: 10,
                        total: 0,
                    }),
                    dimensionsQuery
                )
            ).toEqual({ dimensions: [], nextPage: undefined })
        })

        it('throws on a response without dimensions or pager', () => {
            expect(() => toDimensionListPage({}, dimensionsQuery)).toThrow(
                'Invalid response data'
            )
            expect(() =>
                toDimensionListPage({ dimensions: [] }, dimensionsQuery)
            ).toThrow('Invalid response data')
        })

        it('throws on an invalid pager', () => {
            expect(() =>
                toDimensionListPage(
                    createResponse([], {
                        page: 'invalid',
                        pageCount: 1,
                        pageSize: 10,
                        total: 0,
                    }),
                    dimensionsQuery
                )
            ).toThrow('Invalid pager structure')
        })

        it('throws when the dimensions are not an array', () => {
            expect(() =>
                toDimensionListPage(
                    createResponse('not an array'),
                    dimensionsQuery
                )
            ).toThrow('Dimensions is not an array')
        })

        it('throws on invalid dimension items', () => {
            expect(() =>
                toDimensionListPage(
                    createResponse([{ id: 'de-1', name: 'Test result' }]),
                    dimensionsQuery
                )
            ).toThrow('Invalid dimension metadata items')
        })
    })

    describe('a page of stage dimensions', () => {
        it('adds the stage prefix to categories and category option group sets', () => {
            const page = toDimensionListPage(
                createResponse([
                    {
                        id: 'cat-1',
                        name: 'Implementing Partner',
                        dimensionType: 'CATEGORY',
                    },
                    {
                        id: 'cogs-1',
                        name: 'Donor',
                        dimensionType: 'CATEGORY_OPTION_GROUP_SET',
                    },
                ]),
                stageQuery
            )

            expect(page.dimensions.map(({ id }) => id)).toEqual([
                'stage-1.cat-1',
                'stage-1.cogs-1',
            ])
        })

        it('keeps the ids that already carry the stage prefix', () => {
            const page = toDimensionListPage(
                createResponse([{ ...dataElement, id: 'stage-1.de-1' }]),
                stageQuery
            )

            expect(page.dimensions[0]).toMatchObject({
                id: 'stage-1.de-1',
                dimensionId: 'de-1',
                programStageId: 'stage-1',
            })
        })

        it('sets the plain dimension id and the stage, keeping the rest of the item', () => {
            const page = toDimensionListPage(
                createResponse([
                    {
                        id: 'cat-1',
                        name: 'Implementing Partner',
                        dimensionType: 'CATEGORY',
                    },
                ]),
                stageQuery
            )

            expect(page.dimensions).toEqual([
                {
                    id: 'stage-1.cat-1',
                    dimensionId: 'cat-1',
                    programStageId: 'stage-1',
                    name: 'Implementing Partner',
                    dimensionType: 'CATEGORY',
                },
            ])
        })
    })

    it('keys the attributes of a program by its tracked entity type', () => {
        const attribute = {
            id: 'attr-1',
            name: 'First name',
            dimensionType: 'PROGRAM_ATTRIBUTE',
            valueType: 'TEXT',
        }

        const page = toDimensionListPage(
            createResponse([attribute]),
            programAttributeQuery
        )

        expect(page.dimensions).toEqual([
            {
                ...attribute,
                id: 'tet1.attr-1',
                dimensionId: 'attr-1',
                trackedEntityTypeId: 'tet1',
            },
        ])
    })

    describe('the attributes of a tracked entity type', () => {
        it('returns them as one page, keyed by the tracked entity type, keeping the aggregation type and option set', () => {
            const page = toDimensionListPage(
                {
                    trackedEntityTypeAttributes: [
                        {
                            trackedEntityAttribute: {
                                id: 'a1',
                                name: 'Gender',
                                valueType: 'TEXT',
                                aggregationType: 'NONE',
                                optionSet: { id: 'os1' },
                            },
                        },
                    ],
                },
                trackedEntityTypeQuery
            )

            expect(page).toEqual({
                dimensions: [
                    {
                        id: 'tet1.a1',
                        dimensionId: 'a1',
                        name: 'Gender',
                        valueType: 'TEXT',
                        aggregationType: 'NONE',
                        optionSet: { id: 'os1' },
                        dimensionType: 'PROGRAM_ATTRIBUTE',
                        trackedEntityTypeId: 'tet1',
                    },
                ],
            })
        })

        it('throws on a response without attributes', () => {
            expect(() =>
                toDimensionListPage({}, trackedEntityTypeQuery)
            ).toThrow('Invalid response data')
        })

        it('throws on an attribute without a name', () => {
            expect(() =>
                toDimensionListPage(
                    {
                        trackedEntityTypeAttributes: [
                            {
                                trackedEntityAttribute: {
                                    id: 'a1',
                                    valueType: 'TEXT',
                                },
                            },
                        ],
                    },
                    trackedEntityTypeQuery
                )
            ).toThrow('Invalid response data item')
        })
    })
})

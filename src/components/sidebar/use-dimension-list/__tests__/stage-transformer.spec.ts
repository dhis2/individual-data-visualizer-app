import { describe, it, expect } from 'vitest'
import { createStageTransformer } from '../stage-transformer'

const createResponse = (dimensions: object[]) => ({
    dimensions,
    pager: { page: 1, pageCount: 2, pageSize: 10, total: 13 },
})

describe('createStageTransformer', () => {
    const transformer = createStageTransformer('stage-1')

    it('adds the stage prefix to categories and category option group sets', () => {
        const result = transformer(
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
            ])
        )

        expect(result.dimensions.map((dimension) => dimension.id)).toEqual([
            'stage-1.cat-1',
            'stage-1.cogs-1',
        ])
    })

    it('keeps the ids that already carry the stage prefix', () => {
        const result = transformer(
            createResponse([
                {
                    id: 'stage-1.de-1',
                    name: 'Test result',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'TEXT',
                },
            ])
        )

        expect(result.dimensions[0]).toMatchObject({
            id: 'stage-1.de-1',
            dimensionId: 'de-1',
            programStageId: 'stage-1',
        })
    })

    it('sets the plain dimension id and the stage, keeping the rest of the item', () => {
        const result = transformer(
            createResponse([
                {
                    id: 'cat-1',
                    name: 'Implementing Partner',
                    dimensionType: 'CATEGORY',
                },
            ])
        )

        expect(result).toEqual({
            dimensions: [
                {
                    id: 'stage-1.cat-1',
                    dimensionId: 'cat-1',
                    programStageId: 'stage-1',
                    name: 'Implementing Partner',
                    dimensionType: 'CATEGORY',
                },
            ],
            nextPage: 2,
        })
    })
})

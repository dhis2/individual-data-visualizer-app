import type { SavedVisualization, DimensionRecord } from '@types'
import { describe, it, expect } from 'vitest'
import {
    supplementDimensionMetadata,
    extractTrackedEntityTypeMetadata,
    extractProgramDimensionsMetadata,
    extractDimensionMetadata,
    extractValueMetadata,
    extractMetadataFromVisualization,
} from '../visualization'

describe('supplementDimensionMetadata', () => {
    it('should add prefixed dimension metadata for dimensions with matching metadata items', () => {
        const metadataInput = {
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
            },
            dimension2: {
                id: 'dimension2',
                name: 'Dimension Two',
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'dimension1',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'TEXT',
                    optionSet: { id: 'optionSet1' },
                } as DimensionRecord,
            ],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
                dimensionType: 'DATA_ELEMENT',
                optionSetId: 'optionSet1',
                valueType: 'TEXT',
            },
            dimension2: {
                id: 'dimension2',
                name: 'Dimension Two',
            },
        })
    })

    it('should handle dimensions with program and programStage', () => {
        const metadataInput = {
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [],
            rows: [
                {
                    dimension: 'dimension1',
                    dimensionType: 'DATA_ELEMENT',
                    program: { id: 'program1' },
                    programStage: { id: 'stage1' },
                } as DimensionRecord,
            ],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
            },
            'stage1.dimension1': {
                id: 'stage1.dimension1',
                name: 'Dimension One',
                dimensionType: 'DATA_ELEMENT',
                programId: 'program1',
                programStageId: 'stage1',
            },
        })
    })

    it('should skip dimensions without matching metadata items', () => {
        const metadataInput = {
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'dimension1',
                    dimensionType: 'DATA_ELEMENT',
                } as DimensionRecord,
                {
                    dimension: 'dimension2', // No matching metadata
                    dimensionType: 'DATA_ELEMENT',
                } as DimensionRecord,
            ],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
                dimensionType: 'DATA_ELEMENT',
            },
        })
    })

    it('should skip user org unit metadata items', () => {
        const metadataInput = {
            ou: {
                organisationUnits: ['ou1', 'ou2'],
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'ou',
                    dimensionType: 'ORGANISATION_UNIT',
                } as DimensionRecord,
            ],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            ou: {
                organisationUnits: ['ou1', 'ou2'],
            },
        })
    })

    it('should skip metadata items without name', () => {
        const metadataInput = {
            dimension1: {
                id: 'dimension1',
                // No name property
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'dimension1',
                    dimensionType: 'DATA_ELEMENT',
                } as DimensionRecord,
            ],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dimension1: {
                id: 'dimension1',
            },
        })
    })

    it('should include valueType and optionSet when available', () => {
        const metadataInput = {
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'dimension1',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'NUMBER',
                    optionSet: { id: 'optionSet1' },
                } as DimensionRecord,
            ],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'NUMBER',
                optionSetId: 'optionSet1',
            },
        })
    })

    it('should include legendSet when available', () => {
        const metadataInput = {
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
            },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'dimension1',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'NUMBER',
                    legendSet: { id: 'legendSet1', name: 'Legend Set 1' },
                    items: [],
                } as DimensionRecord,
            ],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dimension1: {
                id: 'dimension1',
                name: 'Dimension One',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'NUMBER',
                legendSetId: 'legendSet1',
            },
        })
    })

    it('should handle multiple dimensions from columns, rows, and filters', () => {
        const metadataInput = {
            dim1: { id: 'dim1', name: 'Dimension 1' },
            dim2: { id: 'dim2', name: 'Dimension 2' },
            dim3: { id: 'dim3', name: 'Dimension 3' },
        }

        const visualization = {
            outputType: 'EVENT' as const,
            columns: [
                {
                    dimension: 'dim1',
                    dimensionType: 'DATA_ELEMENT',
                } as DimensionRecord,
            ],
            rows: [
                {
                    dimension: 'dim2',
                    dimensionType: 'DATA_ELEMENT',
                } as DimensionRecord,
            ],
            filters: [
                {
                    dimension: 'dim3',
                    dimensionType: 'DATA_ELEMENT',
                } as DimensionRecord,
            ],
        } as unknown as SavedVisualization

        const result = supplementDimensionMetadata(metadataInput, visualization)

        expect(result).toEqual({
            dim1: {
                id: 'dim1',
                name: 'Dimension 1',
                dimensionType: 'DATA_ELEMENT',
            },
            dim2: {
                id: 'dim2',
                name: 'Dimension 2',
                dimensionType: 'DATA_ELEMENT',
            },
            dim3: {
                id: 'dim3',
                name: 'Dimension 3',
                dimensionType: 'DATA_ELEMENT',
            },
        })
    })
})

describe('extractTrackedEntityTypeMetadata', () => {
    it('should return tracked entity type metadata when trackedEntityType exists', () => {
        const visualization = {
            trackedEntityType: {
                id: 'trackedEntity1',
                name: 'Person',
            },
        } as unknown as SavedVisualization

        const result = extractTrackedEntityTypeMetadata(visualization)

        expect(result).toEqual({
            trackedEntity1: {
                id: 'trackedEntity1',
                name: 'Person',
            },
        })
    })

    it('should return empty object when trackedEntityType does not exist', () => {
        const visualization = {} as SavedVisualization

        const result = extractTrackedEntityTypeMetadata(visualization)

        expect(result).toEqual({})
    })
})

describe('extractProgramDimensionsMetadata', () => {
    it('should return programs for EVENT outputType', () => {
        const visualization = {
            outputType: 'EVENT' as const,
            programDimensions: [
                {
                    id: 'program1',
                    name: 'Program 1',
                    programStages: [
                        {
                            id: 'stage1',
                            name: 'Stage 1',
                        },
                    ],
                },
            ],
        } as unknown as SavedVisualization

        const result = extractProgramDimensionsMetadata(visualization)

        expect(result).toHaveProperty('program1')
        expect(result.program1).toMatchObject({
            id: 'program1',
            name: 'Program 1',
        })
    })

    it('should return programs for TRACKED_ENTITY_INSTANCE outputType', () => {
        const visualization = {
            outputType: 'TRACKED_ENTITY_INSTANCE' as const,
            programDimensions: [
                {
                    id: 'program1',
                    name: 'Program 1',
                },
            ],
        } as unknown as SavedVisualization

        const result = extractProgramDimensionsMetadata(visualization)

        expect(result.program1).toMatchObject({
            id: 'program1',
            name: 'Program 1',
        })
    })
})

describe('extractDimensionMetadata', () => {
    it('should return dimension metadata from dataElementDimensions', () => {
        const visualization = {
            dataElementDimensions: [
                {
                    dataElement: {
                        id: 'dataElement1',
                        name: 'Data Element 1',
                    },
                },
            ],
        } as unknown as SavedVisualization

        const result = extractDimensionMetadata(visualization)

        expect(result).toHaveProperty('dataElement1')
        expect(result.dataElement1).toHaveProperty('id', 'dataElement1')
        expect(result.dataElement1).toHaveProperty('name', 'Data Element 1')
    })

    it('registers the selected items of categories, category option group sets and org unit group sets', () => {
        const visualization = {
            categoryDimensions: [
                {
                    category: { id: 'category1', name: 'Partner' },
                    categoryOptions: [{ id: 'option1', name: 'APHIAplus' }],
                },
            ],
            categoryOptionGroupSetDimensions: [
                {
                    categoryOptionGroupSet: { id: 'cogs1', name: 'Funding' },
                    categoryOptionGroups: [{ id: 'cog1', name: 'CDC' }],
                },
            ],
            organisationUnitGroupSetDimensions: [
                {
                    organisationUnitGroupSet: { id: 'ougs1', name: 'Type' },
                    organisationUnitGroups: [{ id: 'oug1', name: 'Clinic' }],
                },
            ],
        } as unknown as SavedVisualization

        const result = extractDimensionMetadata(visualization)

        expect(result).toEqual({
            category1: { id: 'category1', name: 'Partner' },
            option1: { id: 'option1', name: 'APHIAplus' },
            cogs1: { id: 'cogs1', name: 'Funding' },
            cog1: { id: 'cog1', name: 'CDC' },
            ougs1: { id: 'ougs1', name: 'Type' },
            oug1: { id: 'oug1', name: 'Clinic' },
        })
    })

    it('registers a dimension with all items selected', () => {
        const visualization = {
            categoryDimensions: [
                {
                    category: { id: 'category1', name: 'Partner' },
                    categoryOptions: [],
                },
            ],
        } as unknown as SavedVisualization

        const result = extractDimensionMetadata(visualization)

        expect(result).toEqual({
            category1: { id: 'category1', name: 'Partner' },
        })
    })

    it('should return empty object when no dimensions exist', () => {
        const visualization = {} as SavedVisualization

        const result = extractDimensionMetadata(visualization)

        expect(result).toEqual({})
    })
})

describe('extractValueMetadata', () => {
    const item = {
        name: 'Weight',
        aggregationType: 'AVERAGE',
        valueType: 'NUMBER',
    }

    it('registers a data element value under its stage', () => {
        const visualization = {
            value: { id: 'de1', programStage: { id: 'stage1' } },
            dataElementValueDimension: { id: 'de1', ...item },
        } as unknown as SavedVisualization

        expect(extractValueMetadata(visualization)).toEqual({
            'stage1.de1': { id: 'de1', ...item, dimensionType: 'DATA_ELEMENT' },
        })
    })

    it('registers an attribute value under the tracked entity type', () => {
        const visualization = {
            outputType: 'TRACKED_ENTITY_INSTANCE',
            trackedEntityType: { id: 'tet1' },
            value: { id: 'tea1' },
            attributeValueDimension: { id: 'tea1', ...item },
        } as unknown as SavedVisualization

        expect(extractValueMetadata(visualization)).toEqual({
            'tet1.tea1': {
                id: 'tea1',
                ...item,
                dimensionType: 'PROGRAM_ATTRIBUTE',
            },
        })
    })

    it('registers an attribute value plain when there is no tracked entity type', () => {
        const visualization = {
            value: { id: 'tea1' },
            attributeValueDimension: { id: 'tea1', ...item },
        } as unknown as SavedVisualization

        expect(extractValueMetadata(visualization)).toEqual({
            tea1: { id: 'tea1', ...item, dimensionType: 'PROGRAM_ATTRIBUTE' },
        })
    })

    it('returns nothing when the visualization has no cell value', () => {
        expect(extractValueMetadata({} as SavedVisualization)).toEqual({})
    })

    it('returns nothing when the API resolved no item for the value', () => {
        expect(
            extractValueMetadata({
                value: { id: 'gone1' },
            } as unknown as SavedVisualization)
        ).toEqual({})
    })
})

describe('extractMetadataFromVisualization', () => {
    it.each(['EVENT', 'ENROLLMENT'] as const)(
        'registers the registration org unit of a %s pivot table under its tracked entity type',
        (outputType) => {
            const visualization = {
                type: 'PIVOT_TABLE',
                outputType,
                columns: [
                    {
                        dimension: 'registrationOu',
                        dimensionType: 'ORGANISATION_UNIT',
                        items: [{ id: 'USER_ORGUNIT' }],
                        program: { id: 'prog' },
                    },
                ],
                rows: [],
                filters: [],
                metaData: {},
                programDimensions: [
                    {
                        id: 'prog',
                        name: 'Program',
                        programType: 'WITH_REGISTRATION',
                        trackedEntityType: { id: 'tet', name: 'Person' },
                        programStages: [],
                    },
                ],
            } as unknown as SavedVisualization

            expect(
                extractMetadataFromVisualization(visualization)['tet.ou']
            ).toMatchObject({
                id: 'tet.ou',
                dimensionId: 'ou',
                name: 'Registration org. unit',
                trackedEntityTypeId: 'tet',
            })
        }
    )

    /* The layout dimension itself carries no aggregation type, so it comes
     * from the visualization's data element and attribute lists. */
    it("registers a layout item's own aggregation type", () => {
        const visualization = {
            type: 'PIVOT_TABLE',
            outputType: 'EVENT',
            columns: [
                {
                    dimension: 'de1',
                    dimensionType: 'PROGRAM_DATA_ELEMENT',
                    programStage: { id: 'stage' },
                    items: [],
                },
                {
                    dimension: 'attr1',
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    items: [],
                },
            ],
            rows: [],
            filters: [],
            metaData: {},
            dataElementDimensions: [
                {
                    dataElement: {
                        id: 'de1',
                        name: 'Weight',
                        aggregationType: 'NONE',
                    },
                },
            ],
            attributeDimensions: [
                {
                    attribute: {
                        id: 'attr1',
                        name: 'Age',
                        aggregationType: 'SUM',
                    },
                },
            ],
            programDimensions: [
                {
                    id: 'prog',
                    name: 'Program',
                    programType: 'WITH_REGISTRATION',
                    trackedEntityType: { id: 'tet', name: 'Person' },
                    programStages: [{ id: 'stage', name: 'Stage' }],
                },
            ],
        } as unknown as SavedVisualization

        const metadata = extractMetadataFromVisualization(visualization)

        expect(metadata['stage.de1']).toMatchObject({ aggregationType: 'NONE' })
        expect(metadata['tet.attr1']).toMatchObject({ aggregationType: 'SUM' })
    })
})

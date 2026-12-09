import { DEFAULT_OPTIONS } from '@constants/options'
import { MetadataStore } from '@modules/metadata/store'
import { getDefaultOptions } from '@modules/options'
import {
    buildCurrentVisFromVisUiConfig,
    toCurrentVis,
} from '@modules/visualization/current-vis'
import { normalizeApiSavedVisualization } from '@modules/visualization/normalize-legacy'
import { getSaveableVisualization } from '@modules/visualization/save'
import {
    getVisualizationState,
    isDefaultOptionValue,
} from '@modules/visualization/state'
import { getVisualizationUiConfig } from '@modules/visualization/ui-config'
import { createMetadataStoreStub } from '@test-utils/metadata-store-stub'
import type {
    ApiSavedVisualization,
    CurrentVisualization,
    DimensionMetadataItem,
    EventVisualizationOptions,
    SavedVisualization,
} from '@types'
import { describe, it, expect } from 'vitest'

const PID = 'pid'
const SID = 'sid'
const UID = 'a3kGcGDCuk6'

const testCases = {
    lineListEnrollment: {
        input: {
            type: 'LINE_LIST',
            outputType: 'ENROLLMENT',
            rows: [],
            columns: [
                {
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [
                        {
                            id: 'USER_ORGUNIT',
                        },
                    ],
                    dimension: 'enrollmentOu',
                    program: { id: PID },
                },
                {
                    dimensionType: 'PROGRAM_INDICATOR',
                    items: [],
                    dimension: 'bcgDoses',
                },
                {
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    items: [],
                    dimension: 'lastName',
                    valueType: 'TEXT',
                },
                {
                    dimensionType: 'PERIOD',
                    items: [],
                    dimension: 'enrollmentDate',
                },
                {
                    dimensionType: 'DATA_X',
                    items: [
                        {
                            id: 'COMPLETED',
                        },
                        {
                            id: 'ACTIVE',
                        },
                    ],
                    dimension: 'programStatus',
                },
                {
                    dimensionType: 'DATA_ELEMENT',
                    items: [],
                    programStage: {
                        id: 'birth',
                    },
                    program: {
                        id: 'IpHINAT79UW',
                    },
                    filter: 'IN:Exclusive;Mixed',
                    dimension: 'infantFeeding',
                    valueType: 'TEXT',
                    optionSet: {
                        id: 'x31y45jvIQL',
                    },
                },
                {
                    dimensionType: 'DATA_ELEMENT',
                    items: [],
                    programStage: {
                        id: 'babyPostnatal',
                    },
                    program: {
                        id: 'IpHINAT79UW',
                    },
                    dimension: 'infantFeeding',
                    valueType: 'TEXT',
                    optionSet: {
                        id: 'x31y45jvIQL',
                    },
                    repetition: {
                        indexes: [-2, -1, 0],
                    },
                },
            ],
            filters: [],
        },
        expected: {
            itemsByDimension: {
                [`${PID}.enrollmentOu`]: ['USER_ORGUNIT'],
                bcgDoses: [],
                lastName: [],
                enrollmentDate: [],
                programStatus: ['COMPLETED', 'ACTIVE'],
                'birth.infantFeeding': [],
                'babyPostnatal.infantFeeding': [],
            },
            conditionsByDimension: {
                'birth.infantFeeding': {
                    condition: 'IN:Exclusive;Mixed',
                },
            },
            repetitionsByDimension: {
                'babyPostnatal.infantFeeding': {
                    mostRecent: 3,
                    oldest: 0,
                },
            },
            visualizationType: 'LINE_LIST',
            layout: {
                columns: [
                    `${PID}.enrollmentOu`,
                    'bcgDoses',
                    'lastName',
                    'enrollmentDate',
                    'programStatus',
                    'birth.infantFeeding',
                    'babyPostnatal.infantFeeding',
                ],
                rows: [],
                filters: [],
            },
            outputType: 'ENROLLMENT',
        },
    },
    lineListEvent: {
        input: {
            type: 'LINE_LIST',
            outputType: 'EVENT',
            rows: [],
            columns: [
                {
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [
                        {
                            id: 'USER_ORGUNIT',
                        },
                    ],
                    dimension: 'ou',
                    program: { id: PID },
                    programStage: { id: SID },
                },
                {
                    dimensionType: 'PERIOD',
                    items: [],
                    dimension: 'enrollmentDate',
                },
                {
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    items: [],
                    filter: 'ILIKE:je',
                    dimension: 'firstName',
                    valueType: 'TEXT',
                },
                {
                    dimensionType: 'PROGRAM_INDICATOR',
                    items: [],
                    dimension: 'bcgDoses',
                },
                {
                    dimensionType: 'ORGANISATION_UNIT_GROUP_SET',
                    items: [
                        {
                            id: 'privateClinic',
                        },
                        {
                            id: 'publicFacility',
                        },
                    ],
                    dimension: 'facilityOwnership',
                },
            ],
            filters: [],
        },
        expected: {
            itemsByDimension: {
                [`${SID}.ou`]: ['USER_ORGUNIT'],
                enrollmentDate: [],
                firstName: [],
                bcgDoses: [],
                facilityOwnership: ['privateClinic', 'publicFacility'],
            },
            conditionsByDimension: {
                firstName: {
                    condition: 'ILIKE:je',
                },
            },
            repetitionsByDimension: {},
            visualizationType: 'LINE_LIST',
            layout: {
                columns: [
                    `${SID}.ou`,
                    'enrollmentDate',
                    'firstName',
                    'bcgDoses',
                    'facilityOwnership',
                ],
                rows: [],
                filters: [],
            },
            outputType: 'EVENT',
        },
    },
    lineListTrackedEntity: {
        input: {
            type: 'LINE_LIST',
            outputType: 'TRACKED_ENTITY_INSTANCE',
            trackedEntityType: { id: 'tetA', name: 'Person' },
            rows: [],
            columns: [
                {
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [
                        {
                            id: 'USER_ORGUNIT',
                        },
                    ],
                    dimension: 'ou',
                },
                {
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    items: [],
                    dimension: 'focusName',
                    valueType: 'TEXT',
                },
                {
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    items: [],
                    dimension: 'localFocusId',
                    valueType: 'TEXT',
                },
                {
                    dimensionType: 'PROGRAM_ATTRIBUTE',
                    items: [],
                    filter: 'GT:100',
                    dimension: 'area',
                    valueType: 'NUMBER',
                },
                {
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [
                        {
                            id: 'bombali',
                        },
                        {
                            id: 'bonthe',
                        },
                        {
                            id: 'bo',
                        },
                        {
                            id: 'kailahun',
                        },
                    ],
                    program: {
                        id: 'incidentDateId',
                    },
                    dimension: 'enrollmentOu',
                },
                {
                    dimensionType: 'PERIOD',
                    items: [],
                    program: {
                        id: 'incidentDateId',
                    },
                    dimension: 'enrollmentDate',
                },
                {
                    dimensionType: 'DATA_ELEMENT',
                    items: [],
                    programStage: {
                        id: 'dateOfFociRegistrationId',
                    },
                    program: {
                        id: 'incidentDateId',
                    },
                    dimension: 'focusDateOfClassification',
                    valueType: 'DATE',
                },
            ],
            filters: [],
        },
        expected: {
            itemsByDimension: {
                'tetA.ou': ['USER_ORGUNIT'],
                'tetA.focusName': [],
                'tetA.localFocusId': [],
                'tetA.area': [],
                'incidentDateId.enrollmentOu': [
                    'bombali',
                    'bonthe',
                    'bo',
                    'kailahun',
                ],
                'incidentDateId.enrollmentDate': [],
                'dateOfFociRegistrationId.focusDateOfClassification': [],
            },
            conditionsByDimension: {
                'tetA.area': {
                    condition: 'GT:100',
                },
            },
            repetitionsByDimension: {},
            visualizationType: 'LINE_LIST',
            layout: {
                columns: [
                    'tetA.ou',
                    'tetA.focusName',
                    'tetA.localFocusId',
                    'tetA.area',
                    'incidentDateId.enrollmentOu',
                    'incidentDateId.enrollmentDate',
                    'dateOfFociRegistrationId.focusDateOfClassification',
                ],
                rows: [],
                filters: [],
            },
            outputType: 'TRACKED_ENTITY_INSTANCE',
        },
    },
}

describe('getVisualizationUiConfig', () => {
    const emptyStore = createMetadataStoreStub()

    it.each(Object.entries(testCases))(
        'should return correct config for %s visualization',
        (_name, { input, expected }) => {
            const result = getVisualizationUiConfig(
                input as unknown as SavedVisualization,
                emptyStore
            )
            expect(result).toEqual({ ...expected, options: DEFAULT_OPTIONS })
        }
    )

    /* The result is merged into the existing visUiConfig, so the key has to be
     * present-but-undefined to clear a previously loaded cell value rather than
     * leaving it in place. */
    it('emits cellValue as an own key even when the saved vis has no value', () => {
        const input = {
            type: 'PIVOT_TABLE',
            outputType: 'EVENT',
            rows: [],
            columns: [],
            filters: [],
        } as unknown as SavedVisualization

        const result = getVisualizationUiConfig(input, emptyStore)

        expect(Object.hasOwn(result, 'cellValue')).toBe(true)
        expect(result.cellValue).toBeUndefined()
    })

    it.each(['EVENT', 'ENROLLMENT'] as const)(
        'keys a saved registrationOu of a %s pivot table under its tracked entity type',
        (outputType) => {
            const input = {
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
                programDimensions: [
                    {
                        id: 'prog',
                        programType: 'WITH_REGISTRATION',
                        trackedEntityType: { id: 'tet' },
                    },
                ],
            } as unknown as SavedVisualization

            const result = getVisualizationUiConfig(input, emptyStore)

            expect(result.layout.columns).toEqual(['tet.ou'])
            expect(result.itemsByDimension['tet.ou']).toEqual(['USER_ORGUNIT'])
        }
    )

    const buildCellValueInput = (overrides: Partial<SavedVisualization> = {}) =>
        ({
            type: 'PIVOT_TABLE',
            outputType: 'EVENT',
            rows: [],
            columns: [],
            filters: [],
            aggregationType: 'AVERAGE',
            ...overrides,
        }) as unknown as SavedVisualization

    const storeWithDimension = (id: string) =>
        createMetadataStoreStub({
            dimensions: { [id]: { id } as DimensionMetadataItem },
        })

    it('keys a data element cell value by its stage', () => {
        const result = getVisualizationUiConfig(
            buildCellValueInput({
                value: { id: 'de1', programStage: { id: 's1' } },
            }),
            storeWithDimension('s1.de1')
        )

        expect(result.cellValue).toEqual({
            id: 's1.de1',
            aggregationType: 'AVERAGE',
        })
    })

    /* The value names no type: the store is what tells a tracked entity
     * attribute, keyed under its tracked entity type, from a plain item. */
    it('keys an attribute cell value under the tracked entity type', () => {
        const result = getVisualizationUiConfig(
            buildCellValueInput({
                value: { id: 'attr1' },
                programDimensions: [
                    {
                        id: 'prog',
                        programType: 'WITH_REGISTRATION',
                        trackedEntityType: { id: 'tet' },
                    },
                ] as SavedVisualization['programDimensions'],
            }),
            storeWithDimension('tet.attr1')
        )

        expect(result.cellValue?.id).toBe('tet.attr1')
    })

    it('throws when the cell value has no metadata', () => {
        expect(() =>
            getVisualizationUiConfig(
                buildCellValueInput({ value: { id: 'de1' } }),
                emptyStore
            )
        ).toThrow('de1')
    })

    it('extracts option fields from the saved vis and overrides the base options', () => {
        const input = {
            type: 'LINE_LIST',
            outputType: 'EVENT',
            rows: [],
            columns: [],
            filters: [],
            hideTitle: true,
            title: 'My Saved Title',
            fontSize: 'LARGE',
        } as unknown as SavedVisualization

        const baseOptions = {
            ...DEFAULT_OPTIONS,
            digitGroupSeparator: 'COMMA' as const,
            hideTitle: false,
        }

        const result = getVisualizationUiConfig(input, emptyStore, baseOptions)

        expect(result.options).toEqual({
            ...baseOptions,
            hideTitle: true,
            title: 'My Saved Title',
            fontSize: 'LARGE',
        })
    })

    /* End of the load path for a visualization saved with a legend set and a
     * raw-value filter: the grouping is gone from the store, so the dimension
     * modal shows "No grouping" rather than an empty legend transfer. */
    it('carries a dropped grouping through to the conditions state', () => {
        const apiVis = {
            type: 'LINE_LIST',
            outputType: 'EVENT',
            columns: [
                {
                    dimension: UID,
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'NUMBER',
                    programStage: { id: SID },
                    legendSet: { id: 'OrkEzxZEH4X' },
                    filter: 'LE:5',
                },
            ],
            rows: [],
            filters: [],
            programDimensions: [],
        } as unknown as ApiSavedVisualization

        const result = getVisualizationUiConfig(
            normalizeApiSavedVisualization(apiVis),
            emptyStore
        )

        expect(result.conditionsByDimension[`${SID}.${UID}`]).toEqual({
            condition: 'LE:5',
            legendSet: undefined,
        })
    })
})

describe('getSaveableVisualization', () => {
    it('strips dimensionType and valueType from columns and filters', () => {
        const vis = {
            columns: [
                {
                    dimension: 'a',
                    dimensionType: 'SOME_TYPE',
                    valueType: 'TEXT',
                },
            ],
            rows: [],
            filters: [
                {
                    dimension: 'b',
                    dimensionType: 'OTHER',
                    valueType: 'NUMBER',
                },
            ],
        } as unknown as SavedVisualization

        const saved = getSaveableVisualization(vis)

        expect(saved.columns).toBeDefined()
        const col0 = (saved.columns as Array<Record<string, unknown>>)[0]
        expect(col0.dimension).toBe('a')
        expect('dimensionType' in col0).toBe(false)
        expect('valueType' in col0).toBe(false)

        expect(saved.filters).toBeDefined()
        const filt0 = (saved.filters as Array<Record<string, unknown>>)[0]
        expect(filt0.dimension).toBe('b')
        expect('dimensionType' in filt0).toBe(false)
        expect('valueType' in filt0).toBe(false)
    })

    it('removes legacy property before saving', () => {
        const vis = {
            legacy: true,
            columns: [],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        const saved = getSaveableVisualization(vis)
        expect('legacy' in (saved as Record<string, unknown>)).toBe(false)
    })

    /* Analytics rejects the dimension id (enrollmentDate) as a sort */
    it('saves the sort as the header name analytics sorts by', () => {
        const sorting = [{ dimension: 'enrollmentdate', direction: 'ASC' }]
        const vis = {
            sorting,
            columns: [],
            rows: [],
            filters: [],
        } as unknown as SavedVisualization

        expect(getSaveableVisualization(vis).sorting).toEqual(sorting)
    })
})

describe('normalizeApiSavedVisualization', () => {
    const buildApiVis = (
        overrides: Partial<ApiSavedVisualization> = {}
    ): ApiSavedVisualization =>
        ({
            type: 'LINE_LIST',
            outputType: 'EVENT',
            columns: [],
            rows: [],
            filters: [],
            programDimensions: [],
            ...overrides,
        }) as unknown as ApiSavedVisualization

    const dimensionsOf = (vis: SavedVisualization): string[] =>
        [
            ...(vis.columns ?? []),
            ...(vis.rows ?? []),
            ...(vis.filters ?? []),
        ].map((dim) => dim.dimension)

    it.each(['dy', 'latitude', 'longitude'])(
        'drops the legacy %s dimension and marks the vis legacy',
        (ignoredDimensionId) => {
            const result = normalizeApiSavedVisualization(
                buildApiVis({
                    rows: [
                        { dimension: ignoredDimensionId },
                        { dimension: 'ou', dimensionType: 'ORGANISATION_UNIT' },
                    ] as ApiSavedVisualization['rows'],
                })
            )

            expect(dimensionsOf(result)).toEqual(['ou'])
            expect(result.legacy).toBe(true)
        }
    )

    it('does not mark a vis legacy when it carries no dropped legacy dimension', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                rows: [
                    { dimension: 'ou', dimensionType: 'ORGANISATION_UNIT' },
                ] as ApiSavedVisualization['rows'],
            })
        )

        expect(dimensionsOf(result)).toEqual(['ou'])
        expect(result.legacy).toBeUndefined()
    })

    it.each([
        ['createdDate', 'created'],
        ['completedDate', 'completed'],
        ['lastUpdatedOn', 'lastUpdated'],
    ])('renames %s to %s and marks the vis legacy', (oldId, newId) => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                columns: [
                    { dimension: oldId, dimensionType: 'PERIOD' },
                ] as ApiSavedVisualization['columns'],
            })
        )

        expect(dimensionsOf(result)).toContain(newId)
        expect(dimensionsOf(result)).not.toContain(oldId)
        expect(result.legacy).toBe(true)
    })

    it('leaves a canonical vis untouched and does not mark it legacy', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                columns: [
                    {
                        dimension: 'created',
                        dimensionType: 'PERIOD',
                        programStage: { id: SID },
                    },
                ] as ApiSavedVisualization['columns'],
            })
        )

        expect(dimensionsOf(result)).toEqual(['created'])
        expect(result.legacy).toBeUndefined()
    })

    it('marks legacy when top-level program/programStage is present', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                program: { id: PID },
                programStage: { id: SID },
                columns: [
                    { dimension: UID, dimensionType: 'DATA_ELEMENT' },
                ] as ApiSavedVisualization['columns'],
            } as Partial<ApiSavedVisualization>)
        )

        expect(result.legacy).toBe(true)
    })

    it('marks legacy when a `pe` dimension is converted to a time dimension', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                outputType: 'EVENT',
                columns: [
                    { dimension: 'pe', dimensionType: 'PERIOD' },
                ] as ApiSavedVisualization['columns'],
            })
        )

        expect(dimensionsOf(result)).toContain('eventDate')
        expect(result.legacy).toBe(true)
    })

    it('marks legacy when an `orgUnitField` is converted to an ou filter', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                orgUnitField: 'someOuField',
            } as Partial<ApiSavedVisualization>)
        )

        expect(dimensionsOf(result)).toContain('ou')
        expect(result.legacy).toBe(true)
    })

    it('marks legacy when a top-level `programStatus` is converted to a filter', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                programStatus: 'COMPLETED',
            } as Partial<ApiSavedVisualization>)
        )

        expect(dimensionsOf(result)).toContain('programStatus')
        expect(result.legacy).toBe(true)
    })

    it('turns a top-level `eventStatus` into an event status filter on the stage', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                type: 'PIVOT_TABLE',
                program: { id: PID },
                programStage: { id: SID },
                eventStatus: 'ACTIVE',
            } as Partial<ApiSavedVisualization>)
        )

        expect(result.filters).toEqual([
            {
                dimension: 'eventStatus',
                items: [{ id: 'ACTIVE' }],
                program: { id: PID },
                programStage: { id: SID },
            },
        ])
        expect(result).not.toHaveProperty('eventStatus')
        expect(result.legacy).toBe(true)
    })

    it('honours an explicit incoming legacy flag', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legacy: true } as Partial<ApiSavedVisualization>)
        )

        expect(result.legacy).toBe(true)
    })

    it('reads the enrollment `ou` of a tracked entity line list as a legacy `enrollmentOu`', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                type: 'LINE_LIST',
                outputType: 'TRACKED_ENTITY_INSTANCE',
                columns: [
                    { dimension: 'ou', dimensionType: 'ORGANISATION_UNIT' },
                    {
                        dimension: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                        program: { id: PID },
                    },
                ] as ApiSavedVisualization['columns'],
            })
        )

        expect(dimensionsOf(result)).toEqual(['ou', 'enrollmentOu'])
        expect(result.legacy).toBe(true)
    })

    it('does not mark a vis legacy when it has an `enrollmentOu`', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                type: 'LINE_LIST',
                outputType: 'TRACKED_ENTITY_INSTANCE',
                columns: [
                    { dimension: 'ou', dimensionType: 'ORGANISATION_UNIT' },
                    {
                        dimension: 'enrollmentOu',
                        dimensionType: 'ORGANISATION_UNIT',
                        program: { id: PID },
                    },
                ] as ApiSavedVisualization['columns'],
            })
        )

        expect(dimensionsOf(result)).toEqual(['ou', 'enrollmentOu'])
        expect(result.legacy).toBeUndefined()
    })

    it('reads a bare `ou` in an enrollment line list with a top-level program as a legacy `enrollmentOu`', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                type: 'LINE_LIST',
                outputType: 'ENROLLMENT',
                program: { id: PID },
                columns: [
                    { dimension: 'ou', dimensionType: 'ORGANISATION_UNIT' },
                ] as ApiSavedVisualization['columns'],
            } as Partial<ApiSavedVisualization>)
        )

        expect(result.columns).toEqual([
            expect.objectContaining({
                dimension: 'enrollmentOu',
                program: { id: PID },
            }),
        ])
        expect(result.legacy).toBe(true)
    })

    it('maps a legacy visualization with no title to a hidden title', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legacy: true, hideTitle: false })
        )

        expect(result.hideTitle).toBe(true)
    })

    it('maps a legacy visualization with a title to a shown title', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legacy: true, hideTitle: true, title: 'Kept' })
        )

        expect(result.hideTitle).toBe(false)
        expect(result.title).toBe('Kept')
    })

    it('treats a legacy whitespace-only title as no title', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legacy: true, title: '  ' })
        )

        expect(result.hideTitle).toBe(true)
    })

    it('hides the subtitle of a legacy visualization that has none', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legacy: true, hideSubtitle: false })
        )

        expect(result.hideSubtitle).toBe(true)
    })

    it('shows the subtitle of a legacy visualization that has one', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legacy: true, hideSubtitle: true, subtitle: 'Kept' })
        )

        expect(result.hideSubtitle).toBe(false)
    })

    it('honours the stored hideSubtitle on a non-legacy visualization', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ hideSubtitle: false })
        )

        expect(result.hideSubtitle).toBe(false)
    })

    it('honours the stored hideTitle on a non-legacy visualization', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ hideTitle: false })
        )

        expect(result.hideTitle).toBe(false)
    })

    it('hides the title on a visualization made legacy by an upgrade', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                hideTitle: false,
                program: { id: PID },
            } as Partial<ApiSavedVisualization>)
        )

        expect(result.legacy).toBe(true)
        expect(result.hideTitle).toBe(true)
    })

    it('leaves the stage event `ou` (with programStage) as `ou`', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                type: 'LINE_LIST',
                outputType: 'EVENT',
                columns: [
                    {
                        dimension: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                        program: { id: PID },
                        programStage: { id: SID },
                    },
                ] as ApiSavedVisualization['columns'],
            })
        )

        expect(dimensionsOf(result)).toEqual(['ou'])
    })

    const buildTrackedEntityLineList = (dim: Record<string, unknown>) =>
        buildApiVis({
            outputType: 'TRACKED_ENTITY_INSTANCE',
            columns: [dim] as ApiSavedVisualization['columns'],
        })

    it.each([
        { dimension: 'enrollmentDate', itemId: 'LAST_12_MONTHS' },
        { dimension: 'incidentDate', itemId: '2025' },
        { dimension: 'enrollmentDate', itemId: '2025-01-01_2025-12-31' },
        { dimension: 'programStatus', itemId: 'ACTIVE' },
    ])(
        'strips the program prefix from the $dimension item $itemId and marks the vis legacy',
        ({ dimension, itemId }) => {
            const result = normalizeApiSavedVisualization(
                buildTrackedEntityLineList({
                    dimension,
                    program: { id: PID },
                    items: [{ id: `${PID}.${itemId}` }],
                })
            )

            expect(result.columns?.[0].items).toEqual([{ id: itemId }])
            expect(result.columns?.[0].program).toEqual({ id: PID })
            expect(result.legacy).toBe(true)
        }
    )

    it('strips the program prefix from every item of a dimension', () => {
        const result = normalizeApiSavedVisualization(
            buildTrackedEntityLineList({
                dimension: 'enrollmentDate',
                dimensionType: 'PERIOD',
                program: { id: PID },
                items: [{ id: `${PID}.2025` }, { id: `${PID}.2026` }],
            })
        )

        expect(result.columns?.[0].items).toEqual([
            { id: '2025' },
            { id: '2026' },
        ])
    })

    it('leaves plain items untouched and does not mark the vis legacy', () => {
        const result = normalizeApiSavedVisualization(
            buildTrackedEntityLineList({
                dimension: 'enrollmentDate',
                dimensionType: 'PERIOD',
                program: { id: PID },
                items: [{ id: 'LAST_12_MONTHS' }],
            })
        )

        expect(result.columns?.[0].items).toEqual([{ id: 'LAST_12_MONTHS' }])
        expect(result.legacy).toBeUndefined()
    })

    it("leaves an item whose prefix is not the dimension's program", () => {
        const result = normalizeApiSavedVisualization(
            buildTrackedEntityLineList({
                dimension: 'enrollmentDate',
                dimensionType: 'PERIOD',
                program: { id: PID },
                items: [{ id: 'otherPid.LAST_12_MONTHS' }],
            })
        )

        expect(result.columns?.[0].items).toEqual([
            { id: 'otherPid.LAST_12_MONTHS' },
        ])
        expect(result.legacy).toBeUndefined()
    })

    const LSID = 'OrkEzxZEH4X'

    const buildGroupedVis = (dim: Record<string, unknown>) =>
        buildApiVis({
            columns: [
                {
                    dimension: UID,
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'NUMBER',
                    programStage: { id: SID },
                    legendSet: { id: LSID },
                    ...dim,
                },
            ] as ApiSavedVisualization['columns'],
        })

    it('keeps a legend set that has no filter', () => {
        const result = normalizeApiSavedVisualization(buildGroupedVis({}))

        expect(result.columns?.[0].legendSet).toEqual({ id: LSID })
        expect(result.legacy).toBeUndefined()
    })

    it('keeps a legend set alongside a legend IN filter', () => {
        const result = normalizeApiSavedVisualization(
            buildGroupedVis({ filter: 'IN:legend1;legend2' })
        )

        expect(result.columns?.[0].legendSet).toEqual({ id: LSID })
    })

    /* Grouping makes analytics return legend IDs, so a saved raw-value filter
     * could never match. The filter wins; see the Scope note on the function. */
    it('drops a legend set that conflicts with a raw-value filter', () => {
        const result = normalizeApiSavedVisualization(
            buildGroupedVis({ filter: 'LE:5' })
        )

        expect(result.columns?.[0].legendSet).toBeUndefined()
        expect(result.columns?.[0].filter).toBe('LE:5')
    })

    it('marks the vis legacy when it drops a legend set', () => {
        const result = normalizeApiSavedVisualization(
            buildGroupedVis({ filter: 'LE:5' })
        )

        expect(result.legacy).toBe(true)
    })

    it('drops a legend set on a non-numeric dimension', () => {
        const result = normalizeApiSavedVisualization(
            buildGroupedVis({ valueType: 'TEXT' })
        )

        expect(result.columns?.[0].legendSet).toBeUndefined()
    })

    it('drops the legend set and legend filter of a program indicator', () => {
        const result = normalizeApiSavedVisualization(
            buildGroupedVis({
                dimensionType: 'PROGRAM_INDICATOR',
                valueType: undefined,
                programStage: undefined,
                filter: 'IN:legend1;legend2',
            })
        )

        expect(result.columns?.[0].legendSet).toBeUndefined()
        expect(result.columns?.[0].filter).toBeUndefined()
        expect(result.legacy).toBe(true)
    })

    it('drops a legend that only sets showKey', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({
                legend: { showKey: false },
            } as Partial<ApiSavedVisualization>)
        )

        expect(result).not.toHaveProperty('legend')
        expect(result.legacy).toBeUndefined()
    })

    it.each([
        {
            showKey: true,
            strategy: 'FIXED',
            style: 'FILL',
            set: { id: LSID, displayName: 'Legend' },
        },
        { showKey: false, strategy: 'BY_DATA_ITEM', style: 'TEXT' },
    ])('keeps a legend with a strategy and a style: %j', (legend) => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ legend } as Partial<ApiSavedVisualization>)
        )

        expect(result.legend).toEqual(legend)
    })

    const buildCellValueVis = (
        overrides: Partial<ApiSavedVisualization> = {}
    ) =>
        buildApiVis({
            type: 'PIVOT_TABLE',
            value: { id: UID },
            ...overrides,
        })

    it('fills a missing aggregation type with DEFAULT', () => {
        const result = normalizeApiSavedVisualization(buildCellValueVis())

        expect(result.aggregationType).toBe('DEFAULT')
    })

    const noneItem = { id: UID, aggregationType: 'NONE' as const }

    /* ER let users save DEFAULT for an item that aggregates by NONE. */
    it.each([[undefined], ['DEFAULT' as const]])(
        'turns a %s aggregation type into AVERAGE when the data element aggregates by NONE',
        (aggregationType) => {
            const result = normalizeApiSavedVisualization(
                buildCellValueVis({
                    aggregationType,
                    dataElementValueDimension: noneItem,
                })
            )

            expect(result.aggregationType).toBe('AVERAGE')
            expect(result.legacy).toBeUndefined()
        }
    )

    it('turns DEFAULT into AVERAGE when the attribute aggregates by NONE', () => {
        const result = normalizeApiSavedVisualization(
            buildCellValueVis({
                aggregationType: 'DEFAULT',
                attributeValueDimension: noneItem,
            })
        )

        expect(result.aggregationType).toBe('AVERAGE')
    })

    it('keeps DEFAULT when the item has a type of its own', () => {
        const result = normalizeApiSavedVisualization(
            buildCellValueVis({
                aggregationType: 'DEFAULT',
                dataElementValueDimension: { id: UID, aggregationType: 'SUM' },
            })
        )

        expect(result.aggregationType).toBe('DEFAULT')
    })

    it('keeps an explicit aggregation type when the item aggregates by NONE', () => {
        const result = normalizeApiSavedVisualization(
            buildCellValueVis({
                aggregationType: 'MAX',
                dataElementValueDimension: noneItem,
            })
        )

        expect(result.aggregationType).toBe('MAX')
    })

    it.each(['SUM', 'LAST'] as const)(
        'keeps a saved %s aggregation type',
        (aggregationType) => {
            const result = normalizeApiSavedVisualization(
                buildCellValueVis({ aggregationType })
            )

            expect(result.aggregationType).toBe(aggregationType)
        }
    )

    /* ER let users save types that analytics rejects or gets wrong. */
    it.each([
        'LAST_IN_PERIOD',
        'LAST_IN_PERIOD_AVERAGE_ORG_UNIT',
        'AVERAGE_SUM_ORG_UNIT',
        'MIN_SUM_ORG_UNIT',
        'MAX_SUM_ORG_UNIT',
        'CUSTOM',
    ] as const)('turns a saved %s into AVERAGE', (aggregationType) => {
        const result = normalizeApiSavedVisualization(
            buildCellValueVis({ aggregationType })
        )

        expect(result.aggregationType).toBe('AVERAGE')
    })

    it('turns DEFAULT into AVERAGE when the item aggregates by an unsupported type', () => {
        const result = normalizeApiSavedVisualization(
            buildCellValueVis({
                aggregationType: 'DEFAULT',
                dataElementValueDimension: {
                    id: UID,
                    aggregationType: 'LAST_IN_PERIOD',
                },
            })
        )

        expect(result.aggregationType).toBe('AVERAGE')
    })

    it('leaves the aggregation type unset when there is no cell value', () => {
        const result = normalizeApiSavedVisualization(buildApiVis())

        expect(result.aggregationType).toBeUndefined()
    })

    it('drops an aggregation type that has no cell value', () => {
        const result = normalizeApiSavedVisualization(
            buildApiVis({ aggregationType: 'SUM' })
        )

        expect(result.aggregationType).toBeUndefined()
        expect(result.legacy).toBeUndefined()
    })

    it('does not mark the vis legacy when it fills the aggregation type', () => {
        const result = normalizeApiSavedVisualization(buildCellValueVis())

        expect(result.legacy).toBeUndefined()
    })

    const buildLegacyCellValueVis = (
        value: ApiSavedVisualization['value'],
        valueItem: Partial<ApiSavedVisualization> = {}
    ) =>
        buildCellValueVis({
            program: { id: PID },
            programStage: { id: SID },
            value,
            ...valueItem,
        } as Partial<ApiSavedVisualization>)

    it('moves the root stage onto a data element cell value', () => {
        const result = normalizeApiSavedVisualization(
            buildLegacyCellValueVis(
                { id: UID },
                { dataElementValueDimension: { id: UID } }
            )
        )

        expect(result.value?.programStage).toEqual({ id: SID })
    })

    it('does not give an attribute cell value a stage', () => {
        const result = normalizeApiSavedVisualization(
            buildLegacyCellValueVis(
                { id: UID },
                { attributeValueDimension: { id: UID } }
            )
        )

        expect(result.value?.programStage).toBeUndefined()
    })

    it('does not give a stage to a cell value of unknown type', () => {
        const result = normalizeApiSavedVisualization(
            buildLegacyCellValueVis({ id: UID })
        )

        expect(result.value?.programStage).toBeUndefined()
    })

    it("keeps the cell value's own stage over the root stage", () => {
        const result = normalizeApiSavedVisualization(
            buildLegacyCellValueVis(
                { id: UID, programStage: { id: 'otherStage1' } },
                { dataElementValueDimension: { id: UID } }
            )
        )

        expect(result.value?.programStage).toEqual({ id: 'otherStage1' })
    })

    it('leaves a data element cell value without a stage when there is no root stage', () => {
        const result = normalizeApiSavedVisualization(
            buildCellValueVis({
                program: { id: PID },
                value: { id: UID },
                dataElementValueDimension: { id: UID },
            } as Partial<ApiSavedVisualization>)
        )

        expect(result.value?.programStage).toBeUndefined()
    })
})

describe('getVisualizationState treats default-valued options as unchanged', () => {
    /* The API sends real option values, not a sparse object. digitGroupSeparator
     * is the case that matters: the API sends a value where our default is
     * undefined, and the two must still compare as equal. */
    const apiDefaultOptions: Partial<EventVisualizationOptions> = {
        ...DEFAULT_OPTIONS,
        digitGroupSeparator: 'SPACE',
        hideSubtitle: true,
    }

    const buildApiVis = (
        options: Partial<EventVisualizationOptions> = apiDefaultOptions
    ): ApiSavedVisualization =>
        ({
            type: 'LINE_LIST',
            outputType: 'EVENT',
            columns: [],
            rows: [],
            filters: [],
            programDimensions: [],
            ...options,
        }) as unknown as ApiSavedVisualization

    /* Rebuild currentVis the way the app does: derive a visUiConfig from the
     * loaded vis, then run the real buildCurrentVisFromVisUiConfig (the same
     * function the update thunk uses) so this test can't drift from the app.
     * Dimensions are empty, so an empty metadata store suffices and any diff
     * can only come from options. `instanceDefaults` stands in for the
     * systemSetting-seeded base options. */
    const rebuildCurrentVis = (
        savedVis: SavedVisualization,
        instanceDefaults: EventVisualizationOptions = DEFAULT_OPTIONS
    ): CurrentVisualization => {
        const baseline = toCurrentVis(savedVis)
        const metadataStore = new MetadataStore({})
        return buildCurrentVisFromVisUiConfig({
            previousCurrentVis: baseline,
            visUiConfig: getVisualizationUiConfig(
                baseline,
                metadataStore,
                instanceDefaults
            ),
            metadataStore,
        })
    }

    it('stays SAVED for a freshly loaded vis carrying default-valued options', () => {
        const savedVis = normalizeApiSavedVisualization(buildApiVis())

        const currentVis = rebuildCurrentVis(savedVis)

        expect(getVisualizationState(savedVis, currentVis)).toBe('SAVED')
    })

    it('stays SAVED when a non-default option is set', () => {
        const savedVis = normalizeApiSavedVisualization(
            buildApiVis({
                ...apiDefaultOptions,
                showData: true,
                displayDensity: 'COMFORTABLE',
            })
        )

        const currentVis = rebuildCurrentVis(savedVis)

        expect(getVisualizationState(savedVis, currentVis)).toBe('SAVED')
    })

    it('stays SAVED when the instance separator changed after the vis was saved', () => {
        const savedVis = normalizeApiSavedVisualization(
            buildApiVis({ ...apiDefaultOptions, digitGroupSeparator: 'COMMA' })
        )

        /* The vis keeps the separator seeded at creation (COMMA); it does not
         * follow the instance default, now SPACE — so it stays SAVED. */
        const instanceDefaults = getDefaultOptions('SPACE')
        const currentVis = rebuildCurrentVis(savedVis, instanceDefaults)

        expect(currentVis.digitGroupSeparator).toBe('COMMA')
        expect(getVisualizationState(savedVis, currentVis)).toBe('SAVED')
    })

    /* Reloading after a save merges the loaded vis into the options it was
     * saved from. The API leaves an empty title or subtitle out, so the empty
     * string stays in those options. */
    it.each(['title', 'subtitle'] as const)(
        'stays SAVED when reloaded over options with an empty %s',
        (key) => {
            const savedVis = normalizeApiSavedVisualization(buildApiVis())

            const currentVis = rebuildCurrentVis(savedVis, {
                ...DEFAULT_OPTIONS,
                [key]: '',
            })

            expect(getVisualizationState(savedVis, currentVis)).toBe('SAVED')
        }
    )

    it('hides an empty subtitle when rebuilding', () => {
        const savedVis = normalizeApiSavedVisualization(buildApiVis())

        expect(rebuildCurrentVis(savedVis).hideSubtitle).toBe(true)
    })

    it('shows a populated subtitle when rebuilding', () => {
        const savedVis = normalizeApiSavedVisualization(
            buildApiVis({ ...apiDefaultOptions, subtitle: 'Shown' })
        )

        expect(rebuildCurrentVis(savedVis).hideSubtitle).toBe(false)
    })

    it('is DIRTY when a real option changes', () => {
        const savedVis = normalizeApiSavedVisualization(buildApiVis())

        const currentVis = {
            ...rebuildCurrentVis(savedVis),
            showData: true,
        }

        expect(getVisualizationState(savedVis, currentVis)).toBe('DIRTY')
    })
})

describe('getVisualizationState ignores non-persisted dimension props', () => {
    const base = {
        type: 'LINE_LIST',
        outputType: 'EVENT',
        rows: [],
        filters: [],
    }

    it('is SAVED when dims differ only by dimensionType/valueType', () => {
        const savedVis = {
            ...base,
            columns: [
                {
                    dimension: 'de1',
                    dimensionType: 'PROGRAM_DATA_ELEMENT',
                    program: { id: 'p1' },
                    programStage: { id: 's1' },
                },
            ],
        } as unknown as SavedVisualization
        const currentVis = {
            ...base,
            columns: [
                {
                    dimension: 'de1',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'TEXT',
                    program: { id: 'p1' },
                    programStage: { id: 's1' },
                },
            ],
        } as unknown as CurrentVisualization

        expect(getVisualizationState(savedVis, currentVis)).toBe('SAVED')
    })

    it('is DIRTY when the dimension itself changes', () => {
        const savedVis = {
            ...base,
            columns: [
                { dimension: 'de1', dimensionType: 'PROGRAM_DATA_ELEMENT' },
            ],
        } as unknown as SavedVisualization
        const currentVis = {
            ...base,
            columns: [{ dimension: 'de2', dimensionType: 'DATA_ELEMENT' }],
        } as unknown as CurrentVisualization

        expect(getVisualizationState(savedVis, currentVis)).toBe('DIRTY')
    })
})

describe('isDefaultOptionValue', () => {
    it('treats absent (undefined) as default', () => {
        expect(isDefaultOptionValue('showData', undefined)).toBe(true)
    })

    it('treats a value equal to the default as default', () => {
        // DEFAULT_OPTIONS.showData is false
        expect(isDefaultOptionValue('showData', false)).toBe(true)
    })

    it('treats a value differing from the default as non-default', () => {
        expect(isDefaultOptionValue('showData', true)).toBe(false)
    })

    it('treats any concrete digitGroupSeparator as non-default (its default is undefined)', () => {
        expect(isDefaultOptionValue('digitGroupSeparator', undefined)).toBe(
            true
        )
        expect(isDefaultOptionValue('digitGroupSeparator', 'SPACE')).toBe(false)
    })

    it.each([null, ''])('treats %j as default', (value) => {
        expect(isDefaultOptionValue('title', value)).toBe(true)
        expect(isDefaultOptionValue('showDimensionLabels', value)).toBe(true)
    })

    it('treats a populated text option as non-default', () => {
        expect(isDefaultOptionValue('title', 'My title')).toBe(false)
    })

    it('treats a populated legend as non-default (default legend is undefined)', () => {
        expect(
            isDefaultOptionValue('legend', {
                showKey: false,
                strategy: 'BY_DATA_ITEM',
                style: 'FILL',
            })
        ).toBe(false)
    })
})

import { MetadataStore as MetadataStoreClass } from '@modules/metadata/store'
import type { VisUiConfigState } from '@store/vis-ui-config-slice'
import { createMetadataStoreStub } from '@test-utils/metadata-store-stub'
import type {
    DimensionMetadataItem,
    Layout,
    MetadataItem,
    MetadataStore,
    Program,
} from '@types'
import { describe, it, expect } from 'vitest'
import {
    buildAxis,
    collectProgramDimensions,
    convertLayoutForVisType,
    resolveCellValueContext,
    resolveDimensionTetId,
    resolveLayoutContext,
    resolveTeiFields,
} from '../layout'

const makeDim = (
    overrides: Partial<DimensionMetadataItem>
): DimensionMetadataItem => overrides as DimensionMetadataItem

const testCases = {
    lineListEnrollment: {
        outputType: 'ENROLLMENT',
        input: {
            program: { id: 'child' },
            itemsByDimension: {
                ou: ['USER_ORGUNIT'],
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
            layout: {
                columns: [
                    'ou',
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
        },
        metadata: {
            ou: makeDim({ dimensionId: 'ou', programId: 'child' }),
            bcgDoses: makeDim({ dimensionId: 'bcgDoses' }),
            lastName: makeDim({ dimensionId: 'lastName' }),
            enrollmentDate: makeDim({ dimensionId: 'enrollmentDate' }),
            programStatus: makeDim({ dimensionId: 'programStatus' }),
            'birth.infantFeeding': makeDim({
                dimensionId: 'infantFeeding',
                programStageId: 'birth',
            }),
            'babyPostnatal.infantFeeding': makeDim({
                dimensionId: 'infantFeeding',
                programStageId: 'babyPostnatal',
            }),
        },
        expected: {
            rows: [],
            columns: [
                {
                    dimension: 'ou',
                    items: [
                        {
                            id: 'USER_ORGUNIT',
                        },
                    ],
                    program: { id: 'child' },
                },
                {
                    dimension: 'bcgDoses',
                },
                {
                    dimension: 'lastName',
                },
                {
                    dimension: 'enrollmentDate',
                },
                {
                    dimension: 'programStatus',
                    items: [
                        {
                            id: 'COMPLETED',
                        },
                        {
                            id: 'ACTIVE',
                        },
                    ],
                },
                {
                    dimension: 'infantFeeding',
                    programStage: {
                        id: 'birth',
                    },
                    filter: 'IN:Exclusive;Mixed',
                },
                {
                    dimension: 'infantFeeding',
                    programStage: {
                        id: 'babyPostnatal',
                    },
                    repetition: {
                        indexes: [-2, -1, 0],
                    },
                },
            ],
            filters: [],
        },
    },
    lineListEvent: {
        outputType: 'EVENT',
        input: {
            itemsByDimension: {
                ou: ['USER_ORGUNIT'],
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
            layout: {
                columns: [
                    'ou',
                    'enrollmentDate',
                    'firstName',
                    'bcgDoses',
                    'facilityOwnership',
                ],
                rows: [],
                filters: [],
            },
        },
        metadata: {
            ou: makeDim({
                dimensionId: 'ou',
                programId: 'child',
                programStageId: 'birth',
            }),
            enrollmentDate: makeDim({ dimensionId: 'enrollmentDate' }),
            firstName: makeDim({ dimensionId: 'firstName' }),
            bcgDoses: makeDim({ dimensionId: 'bcgDoses' }),
            facilityOwnership: makeDim({ dimensionId: 'facilityOwnership' }),
        },
        expected: {
            rows: [],
            columns: [
                {
                    dimension: 'ou',
                    items: [
                        {
                            id: 'USER_ORGUNIT',
                        },
                    ],
                    program: { id: 'child' },
                    programStage: { id: 'birth' },
                },
                {
                    dimension: 'enrollmentDate',
                },
                {
                    dimension: 'firstName',
                    filter: 'ILIKE:je',
                },
                {
                    dimension: 'bcgDoses',
                },
                {
                    dimension: 'facilityOwnership',
                    items: [
                        {
                            id: 'privateClinic',
                        },
                        {
                            id: 'publicFacility',
                        },
                    ],
                },
            ],
            filters: [],
        },
    },
    lineListTrackedEntity: {
        input: {
            outputType: 'TRACKED_ENTITY_INSTANCE',
            itemsByDimension: {
                ou: ['USER_ORGUNIT'],
                focusName: [],
                localFocusId: [],
                area: [],
                'program1Id.ou': ['bombali', 'bonthe', 'bo', 'kailahun'],
                'program1Id.enrollmentDate': [],
                'program1Id.stage1Id.focusDateOfClassification': [],
            },
            conditionsByDimension: {
                area: {
                    condition: 'GT:100',
                },
            },
            repetitionsByDimension: {},
            layout: {
                columns: [
                    'ou',
                    'focusName',
                    'localFocusId',
                    'area',
                    'program1Id.ou',
                    'program1Id.enrollmentDate',
                    'program1Id.stage1Id.focusDateOfClassification',
                ],
                rows: [],
                filters: [],
            },
        },
        metadata: {
            ou: makeDim({ dimensionId: 'ou' }),
            focusName: makeDim({ dimensionId: 'focusName' }),
            localFocusId: makeDim({ dimensionId: 'localFocusId' }),
            area: makeDim({ dimensionId: 'area' }),
            'program1Id.ou': makeDim({
                dimensionId: 'ou',
                programId: 'program1Id',
            }),
            'program1Id.enrollmentDate': makeDim({
                dimensionId: 'enrollmentDate',
                programId: 'program1Id',
            }),
            'program1Id.stage1Id.focusDateOfClassification': makeDim({
                dimensionId: 'focusDateOfClassification',
                programId: 'program1Id',
                programStageId: 'stage1Id',
            }),
        },
        expected: {
            rows: [],
            columns: [
                {
                    dimension: 'ou',
                    items: [
                        {
                            id: 'USER_ORGUNIT',
                        },
                    ],
                },
                {
                    dimension: 'focusName',
                },
                {
                    dimension: 'localFocusId',
                },
                {
                    dimension: 'area',
                    filter: 'GT:100',
                },
                {
                    dimension: 'ou',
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
                        id: 'program1Id',
                    },
                },
                {
                    dimension: 'enrollmentDate',
                    program: {
                        id: 'program1Id',
                    },
                },
                {
                    dimension: 'focusDateOfClassification',
                    programStage: {
                        id: 'stage1Id',
                    },
                    program: {
                        id: 'program1Id',
                    },
                },
            ],
            filters: [],
        },
    },
}

describe('buildAxis', () => {
    it.each(Object.entries(testCases))(
        'should produce correct DimensionArray from visUiConfig %s columns',
        (_name, { input, metadata, expected }) => {
            const store = makeStore({
                dims: metadata as Record<string, DimensionMetadataItem>,
            })
            const result = buildAxis(
                input.layout.columns,
                input as unknown as VisUiConfigState,
                store
            )
            expect(result).toEqual(expected.columns)
        }
    )

    it.each(['EVENT', 'ENROLLMENT'] as const)(
        'qualifies the registration org unit with the layout program in a %s pivot table',
        (outputType) => {
            const store = makeStore({
                dims: {
                    'tet.ou': makeDim({
                        id: 'tet.ou',
                        dimensionId: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                        trackedEntityTypeId: 'tet',
                    }),
                    'prog.enrollmentDate': makeDim({
                        id: 'prog.enrollmentDate',
                        dimensionId: 'enrollmentDate',
                        dimensionType: 'PERIOD',
                        programId: 'prog',
                    }),
                },
            })
            const visUiConfig = {
                visualizationType: 'PIVOT_TABLE',
                outputType,
                layout: {
                    columns: ['tet.ou'],
                    rows: ['prog.enrollmentDate'],
                    filters: [],
                },
                itemsByDimension: { 'tet.ou': ['USER_ORGUNIT'] },
                conditionsByDimension: {},
                repetitionsByDimension: {},
            } as unknown as VisUiConfigState

            expect(
                buildAxis(visUiConfig.layout.columns, visUiConfig, store)
            ).toEqual([
                {
                    dimension: 'registrationOu',
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [{ id: 'USER_ORGUNIT' }],
                    program: { id: 'prog' },
                },
            ])
        }
    )

    it.each([
        ['EVENT', 'LINE_LIST'],
        ['ENROLLMENT', 'LINE_LIST'],
        ['TRACKED_ENTITY_INSTANCE', 'LINE_LIST'],
        ['EVENT', 'PIVOT_TABLE'],
        ['ENROLLMENT', 'PIVOT_TABLE'],
    ] as const)(
        'keeps the event and enrollment org units apart in an %s %s',
        (outputType, visualizationType) => {
            const store = makeStore({
                dims: {
                    'stage.ou': makeDim({
                        id: 'stage.ou',
                        dimensionId: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                        programId: 'prog',
                        programStageId: 'stage',
                    }),
                    'prog.enrollmentOu': makeDim({
                        id: 'prog.enrollmentOu',
                        dimensionId: 'enrollmentOu',
                        dimensionType: 'ORGANISATION_UNIT',
                        programId: 'prog',
                    }),
                },
            })
            const visUiConfig = {
                visualizationType,
                outputType,
                layout: {
                    columns: ['stage.ou', 'prog.enrollmentOu'],
                    rows: [],
                    filters: [],
                },
                itemsByDimension: {
                    'stage.ou': ['Bo'],
                    'prog.enrollmentOu': ['Bombali'],
                },
                conditionsByDimension: {},
                repetitionsByDimension: {},
            } as unknown as VisUiConfigState

            expect(
                buildAxis(visUiConfig.layout.columns, visUiConfig, store)
            ).toEqual([
                {
                    dimension: 'ou',
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [{ id: 'Bo' }],
                    program: { id: 'prog' },
                    programStage: { id: 'stage' },
                },
                {
                    dimension: 'enrollmentOu',
                    dimensionType: 'ORGANISATION_UNIT',
                    items: [{ id: 'Bombali' }],
                    program: { id: 'prog' },
                },
            ])
        }
    )

    it('throws when metadata lookup returns undefined for a dimension', () => {
        const input = {
            layout: { columns: ['unknown.dim'], rows: [], filters: [] },
            itemsByDimension: { 'unknown.dim': [] },
            conditionsByDimension: {},
            repetitionsByDimension: {},
        }
        const store = makeStore({})
        expect(() =>
            buildAxis(
                input.layout.columns,
                input as unknown as VisUiConfigState,
                store
            )
        ).toThrow('No dimension found for id "unknown.dim"')
    })
})

const makeStore = ({
    dims = {},
    metadata = {},
    programs = {},
}: {
    dims?: Record<string, DimensionMetadataItem>
    metadata?: Record<string, { id: string; name: string }>
    programs?: Record<string, Program>
}): MetadataStore =>
    createMetadataStoreStub({
        dimensions: dims,
        items: metadata as Record<string, MetadataItem>,
        programs,
    })

const layout = (ids: string[]): VisUiConfigState['layout'] => ({
    columns: ids,
    filters: [],
    rows: [],
})

const baseState = (
    outputType: VisUiConfigState['outputType'],
    ids: string[]
): VisUiConfigState =>
    ({
        outputType,
        layout: layout(ids),
    }) as unknown as VisUiConfigState

describe('resolveTeiFields', () => {
    const trackerProgram = {
        id: 'progA',
        name: 'Child program',
        programType: 'WITH_REGISTRATION',
        trackedEntityType: { id: 'tetA', name: 'Person' },
    } as unknown as Program
    const eventProgram = {
        id: 'progB',
        name: 'Event program',
        programType: 'WITHOUT_REGISTRATION',
    } as unknown as Program

    const tetOuDim: DimensionMetadataItem = {
        id: 'tetA.ou',
        dimensionId: 'ou',
        name: 'Registration org. unit',
        dimensionType: 'ORGANISATION_UNIT',
        trackedEntityTypeId: 'tetA',
    } as DimensionMetadataItem
    const enrollmentOuDim: DimensionMetadataItem = {
        id: 'progA.enrollmentOu',
        dimensionId: 'enrollmentOu',
        name: 'Enrollment org. unit',
        dimensionType: 'ORGANISATION_UNIT',
        programId: 'progA',
    } as DimensionMetadataItem
    const stageOuDim: DimensionMetadataItem = {
        id: 'stage1.ou',
        dimensionId: 'ou',
        name: 'Event org. unit',
        dimensionType: 'ORGANISATION_UNIT',
        programId: 'progA',
        programStageId: 'stage1',
    } as DimensionMetadataItem
    const eventProgramOuDim: DimensionMetadataItem = {
        id: 'evtStage.ou',
        dimensionId: 'ou',
        name: 'Event org. unit',
        dimensionType: 'ORGANISATION_UNIT',
        programId: 'progB',
        programStageId: 'evtStage',
    } as DimensionMetadataItem

    const tea1Dim: DimensionMetadataItem = {
        id: 'tetA.tea1',
        dimensionId: 'tea1',
        name: 'First name',
        dimensionType: 'PROGRAM_ATTRIBUTE',
        trackedEntityTypeId: 'tetA',
    } as DimensionMetadataItem
    const tea2Dim: DimensionMetadataItem = {
        id: 'tetA.tea2',
        dimensionId: 'tea2',
        name: 'Last name',
        dimensionType: 'PROGRAM_ATTRIBUTE',
        trackedEntityTypeId: 'tetA',
    } as DimensionMetadataItem
    const lastUpdatedDim: DimensionMetadataItem = {
        id: 'lastUpdated',
        dimensionId: 'lastUpdated',
        name: 'Last updated on',
        dimensionType: 'PERIOD',
    } as DimensionMetadataItem

    it('TEI vis with TET registration ou → TET resolved from ouDim.trackedEntityTypeId', () => {
        const state = baseState('TRACKED_ENTITY_INSTANCE', [
            'tetA.ou',
            'tetA.tea1',
            'tetA.tea2',
        ])
        const store = makeStore({
            dims: {
                'tetA.ou': tetOuDim,
                'tetA.tea1': tea1Dim,
                'tetA.tea2': tea2Dim,
            },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: { id: 'tetA', name: 'Person' },
            attributeDimensions: [
                { attribute: { id: 'tea1', name: 'First name' } },
                { attribute: { id: 'tea2', name: 'Last name' } },
            ],
        })
    })

    it('TEI vis with stage ou → walks programId → program.trackedEntityType', () => {
        const state = baseState('TRACKED_ENTITY_INSTANCE', ['stage1.ou'])
        const store = makeStore({
            dims: { 'stage1.ou': stageOuDim },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
            programs: { progA: trackerProgram },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: { id: 'tetA', name: 'Person' },
            attributeDimensions: undefined,
        })
    })

    it('TEI vis with enrollment ou → walks programId → program.trackedEntityType', () => {
        const state = baseState('TRACKED_ENTITY_INSTANCE', [
            'progA.enrollmentOu',
        ])
        const store = makeStore({
            dims: { 'progA.enrollmentOu': enrollmentOuDim },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
            programs: { progA: trackerProgram },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: { id: 'tetA', name: 'Person' },
            attributeDimensions: undefined,
        })
    })

    it('TEI vis with no TET-bound dim in layout → throws', () => {
        const state = baseState('TRACKED_ENTITY_INSTANCE', ['lastUpdated'])
        const store = makeStore({
            dims: { lastUpdated: lastUpdatedDim },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
        })

        expect(() => resolveTeiFields(state, store)).toThrow(
            'Cannot resolve trackedEntityType for outputType=TRACKED_ENTITY_INSTANCE: the layout has no dimension carrying TET context'
        )
    })

    it('TEI vis with event-program stage ou → throws (program has no TET)', () => {
        const state = baseState('TRACKED_ENTITY_INSTANCE', ['evtStage.ou'])
        const store = makeStore({
            dims: { 'evtStage.ou': eventProgramOuDim },
            programs: { progB: eventProgram },
        })

        expect(() => resolveTeiFields(state, store)).toThrow(
            'Cannot resolve trackedEntityType for outputType=TRACKED_ENTITY_INSTANCE: the layout has no dimension carrying TET context'
        )
    })

    it('ENROLLMENT vis with enrollment ou and TEAs → attributeDimensions emitted, no TET', () => {
        const state = baseState('ENROLLMENT', [
            'progA.enrollmentOu',
            'tetA.tea1',
        ])
        const store = makeStore({
            dims: {
                'progA.enrollmentOu': enrollmentOuDim,
                'tetA.tea1': tea1Dim,
            },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
            programs: { progA: trackerProgram },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: undefined,
            attributeDimensions: [
                { attribute: { id: 'tea1', name: 'First name' } },
            ],
        })
    })

    it('ENROLLMENT vis with enrollment ou, no TEAs → no TET even though the program is tracker', () => {
        const state = baseState('ENROLLMENT', ['progA.enrollmentOu'])
        const store = makeStore({
            dims: { 'progA.enrollmentOu': enrollmentOuDim },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
            programs: { progA: trackerProgram },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: undefined,
            attributeDimensions: undefined,
        })
    })

    it('EVENT vis with event-program stage ou → no TET, no attributeDimensions', () => {
        const state = baseState('EVENT', ['evtStage.ou'])
        const store = makeStore({
            dims: { 'evtStage.ou': eventProgramOuDim },
            programs: { progB: eventProgram },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: undefined,
            attributeDimensions: undefined,
        })
    })

    it('EVENT vis with tracker-program stage ou and TEA → attributeDimensions populated, no TET', () => {
        const state = baseState('EVENT', ['stage1.ou', 'tetA.tea1'])
        const store = makeStore({
            dims: { 'stage1.ou': stageOuDim, 'tetA.tea1': tea1Dim },
            metadata: { tetA: { id: 'tetA', name: 'Person' } },
            programs: { progA: trackerProgram },
        })

        expect(resolveTeiFields(state, store)).toEqual({
            trackedEntityType: undefined,
            attributeDimensions: [
                { attribute: { id: 'tea1', name: 'First name' } },
            ],
        })
    })

    it('resolved tetId missing from metadata store → throws', () => {
        const state = baseState('TRACKED_ENTITY_INSTANCE', ['tetA.ou'])
        const store = makeStore({
            dims: { 'tetA.ou': tetOuDim },
        })

        expect(() => resolveTeiFields(state, store)).toThrow(
            'No metadata item found for id "tetA"'
        )
    })

    it('layout dim missing from metadata store → throws', () => {
        const state = baseState('EVENT', ['ghost'])
        const store = makeStore({})

        expect(() => resolveTeiFields(state, store)).toThrow(
            'No dimension found for id "ghost"'
        )
    })
})

describe('resolveLayoutContext', () => {
    const trackerProgramA = {
        id: 'progA',
        name: 'Program A',
        programType: 'WITH_REGISTRATION',
        trackedEntityType: { id: 'tetA', name: 'Person' },
    } as unknown as Program
    const trackerProgramC = {
        id: 'progC',
        name: 'Program C',
        programType: 'WITH_REGISTRATION',
        trackedEntityType: { id: 'tetB', name: 'Household' },
    } as unknown as Program
    const eventProgram = {
        id: 'progB',
        name: 'Program B',
        programType: 'WITHOUT_REGISTRATION',
    } as unknown as Program

    const tetOuDim = {
        id: 'tetA.ou',
        dimensionId: 'ou',
        dimensionType: 'ORGANISATION_UNIT',
        trackedEntityTypeId: 'tetA',
    } as DimensionMetadataItem
    const enrollmentOuDim = {
        id: 'progA.enrollmentOu',
        dimensionId: 'enrollmentOu',
        dimensionType: 'ORGANISATION_UNIT',
        programId: 'progA',
    } as DimensionMetadataItem
    const stageOuDim = {
        id: 'stage1.ou',
        dimensionId: 'ou',
        dimensionType: 'ORGANISATION_UNIT',
        programId: 'progA',
        programStageId: 'stage1',
    } as DimensionMetadataItem
    const eventProgramOuDim = {
        id: 'evtStage.ou',
        dimensionId: 'ou',
        dimensionType: 'ORGANISATION_UNIT',
        programId: 'progB',
        programStageId: 'evtStage',
    } as DimensionMetadataItem
    const contextlessTeaDim = {
        id: 'tea1',
        dimensionId: 'tea1',
        dimensionType: 'PROGRAM_ATTRIBUTE',
    } as DimensionMetadataItem
    const teaWithTetDim = {
        id: 'tea1',
        dimensionId: 'tea1',
        dimensionType: 'PROGRAM_ATTRIBUTE',
        trackedEntityTypeId: 'tetA',
    } as DimensionMetadataItem
    const dataElementInTrackerProgramDim = {
        id: 'stage1.de1',
        dimensionId: 'de1',
        dimensionType: 'DATA_ELEMENT',
        programId: 'progA',
        programStageId: 'stage1',
    } as DimensionMetadataItem
    const programIndicatorInOtherTrackerDim = {
        id: 'pi1',
        dimensionId: 'pi1',
        dimensionType: 'PROGRAM_INDICATOR',
        programId: 'progC',
    } as DimensionMetadataItem

    it('collects distinct program and stage ids from the layout', () => {
        const store = makeStore({
            dims: {
                'stage1.ou': stageOuDim,
                'stage1.de1': dataElementInTrackerProgramDim,
                'progA.enrollmentOu': enrollmentOuDim,
            },
            programs: { progA: trackerProgramA },
        })

        const context = resolveLayoutContext(
            ['stage1.ou', 'stage1.de1', 'progA.enrollmentOu'],
            store
        )
        expect(context.programIds).toEqual(['progA'])
        expect(context.programStageIds).toEqual(['stage1'])
    })

    it('returns tetId directly when an ou dim carries it', () => {
        const store = makeStore({
            dims: { 'tetA.ou': tetOuDim },
        })

        expect(resolveLayoutContext(['tetA.ou'], store).tetId).toBe('tetA')
    })

    it('walks programId → program.trackedEntityType for enrollment ou', () => {
        const store = makeStore({
            dims: { 'progA.enrollmentOu': enrollmentOuDim },
            programs: { progA: trackerProgramA },
        })

        expect(resolveLayoutContext(['progA.enrollmentOu'], store).tetId).toBe(
            'tetA'
        )
    })

    it('walks programId → program.trackedEntityType for stage ou', () => {
        const store = makeStore({
            dims: { 'stage1.ou': stageOuDim },
            programs: { progA: trackerProgramA },
        })

        expect(resolveLayoutContext(['stage1.ou'], store).tetId).toBe('tetA')
    })

    it('returns tetId directly when a TEA dim carries it (no OU in layout)', () => {
        const store = makeStore({
            dims: { tea1: teaWithTetDim },
        })

        expect(resolveLayoutContext(['tea1'], store).tetId).toBe('tetA')
    })

    it('walks programId for a non-OU dim (data element in tracker program)', () => {
        const store = makeStore({
            dims: { 'stage1.de1': dataElementInTrackerProgramDim },
            programs: { progA: trackerProgramA },
        })

        expect(resolveLayoutContext(['stage1.de1'], store).tetId).toBe('tetA')
    })

    it('returns the single TET when multiple dims all reference the same TET', () => {
        const store = makeStore({
            dims: {
                'stage1.ou': stageOuDim,
                tea1: teaWithTetDim,
                'stage1.de1': dataElementInTrackerProgramDim,
            },
            programs: { progA: trackerProgramA },
        })

        expect(
            resolveLayoutContext(['stage1.ou', 'tea1', 'stage1.de1'], store)
                .tetId
        ).toBe('tetA')
    })

    it('ignores dims without TET context (event-program stage ou) when another dim provides TET', () => {
        const store = makeStore({
            dims: {
                'evtStage.ou': eventProgramOuDim,
                tea1: teaWithTetDim,
            },
            programs: { progB: eventProgram },
        })

        expect(resolveLayoutContext(['evtStage.ou', 'tea1'], store).tetId).toBe(
            'tetA'
        )
    })

    it('returns null tetId for event-program-only layout (program has no TET)', () => {
        const store = makeStore({
            dims: { 'evtStage.ou': eventProgramOuDim },
            programs: { progB: eventProgram },
        })

        expect(resolveLayoutContext(['evtStage.ou'], store).tetId).toBeNull()
    })

    it('returns null tetId when no layout dim carries TET context', () => {
        const store = makeStore({
            dims: { tea1: contextlessTeaDim },
        })

        expect(resolveLayoutContext(['tea1'], store).tetId).toBeNull()
    })

    it('returns the first TET in layout order when dims reference different TETs', () => {
        /* Multi-TET layouts are an invalid state that the action buttons
         * surface separately via tetCountInLayout; the context picks the
         * first TET id so callers can still render a single-TET context. */
        const store = makeStore({
            dims: {
                tea1: teaWithTetDim,
                pi1: programIndicatorInOtherTrackerDim,
            },
            programs: { progC: trackerProgramC },
        })

        expect(resolveLayoutContext(['tea1', 'pi1'], store).tetId).toBe('tetA')
        expect(resolveLayoutContext(['pi1', 'tea1'], store).tetId).toBe('tetB')
    })

    it('throws when a layout dim is missing from the metadata store', () => {
        const store = makeStore({})

        expect(() => resolveLayoutContext(['ghost'], store)).toThrow(
            'No dimension found for id "ghost"'
        )
    })
})

describe('resolveDimensionTetId', () => {
    const trackerProgramA = {
        id: 'progA',
        name: 'Program A',
        programType: 'WITH_REGISTRATION',
        trackedEntityType: { id: 'tetA', name: 'Person' },
    } as unknown as Program
    const eventProgram = {
        id: 'progB',
        name: 'Program B',
        programType: 'WITHOUT_REGISTRATION',
    } as unknown as Program

    it('returns trackedEntityTypeId directly when the dim carries it', () => {
        const dim = makeDim({
            id: 'tetA.ou',
            dimensionId: 'ou',
            trackedEntityTypeId: 'tetA',
        })
        expect(resolveDimensionTetId(dim, makeStore({}))).toBe('tetA')
    })

    it('walks programId → program.trackedEntityType when no direct TET id', () => {
        const dim = makeDim({
            id: 'stage1.de1',
            dimensionId: 'de1',
            programId: 'progA',
        })
        const store = makeStore({ programs: { progA: trackerProgramA } })
        expect(resolveDimensionTetId(dim, store)).toBe('tetA')
    })

    it('returns null for a program with no TET (event program)', () => {
        const dim = makeDim({
            id: 'evtStage.ou',
            dimensionId: 'ou',
            programId: 'progB',
        })
        const store = makeStore({ programs: { progB: eventProgram } })
        expect(resolveDimensionTetId(dim, store)).toBeNull()
    })

    it('returns null for an event program that has a TET set', () => {
        const dim = makeDim({
            id: 'evtStage.de1',
            dimensionId: 'de1',
            programId: 'progB',
        })
        const store = makeStore({
            programs: {
                progB: {
                    ...eventProgram,
                    trackedEntityType: { id: 'tetA', name: 'Person' },
                },
            },
        })
        expect(resolveDimensionTetId(dim, store)).toBeNull()
    })

    it('returns null for a generic dim (no TET id, no programId)', () => {
        const dim = makeDim({
            id: 'pe',
            dimensionId: 'pe',
            dimensionType: 'PERIOD',
        })
        expect(resolveDimensionTetId(dim, makeStore({}))).toBeNull()
    })
})

describe('collectProgramDimensions', () => {
    it('dedupes programs referenced across layout dims', () => {
        const state = baseState('ENROLLMENT', [
            'stage1.de1',
            'stage1.de2',
            'stage2.de3',
        ])
        const programA = {
            id: 'pA',
            name: 'Program A',
        } as unknown as Program
        const programB = {
            id: 'pB',
            name: 'Program B',
        } as unknown as Program
        const store = makeStore({
            dims: {
                'stage1.de1': {
                    id: 'stage1.de1',
                    dimensionId: 'de1',
                    name: 'DE1',
                    dimensionType: 'DATA_ELEMENT',
                    programId: 'pA',
                    programStageId: 'stage1',
                },
                'stage1.de2': {
                    id: 'stage1.de2',
                    dimensionId: 'de2',
                    name: 'DE2',
                    dimensionType: 'DATA_ELEMENT',
                    programId: 'pA',
                    programStageId: 'stage1',
                },
                'stage2.de3': {
                    id: 'stage2.de3',
                    dimensionId: 'de3',
                    name: 'DE3',
                    dimensionType: 'DATA_ELEMENT',
                    programId: 'pB',
                    programStageId: 'stage2',
                },
            },
            programs: { pA: programA, pB: programB },
        })

        expect(collectProgramDimensions(state, store)).toEqual([
            programA,
            programB,
        ])
    })

    it('skips dims whose metadata has no programId', () => {
        const state = baseState('EVENT', ['lastUpdated'])
        const store = makeStore({
            dims: {
                lastUpdated: {
                    id: 'lastUpdated',
                    dimensionId: 'lastUpdated',
                    name: 'Last updated on',
                    dimensionType: 'PERIOD',
                },
            },
        })

        expect(collectProgramDimensions(state, store)).toEqual([])
    })

    it('throws when a referenced program is missing from the metadata store', () => {
        const state = baseState('EVENT', ['stage1.de1'])
        const store = makeStore({
            dims: {
                'stage1.de1': {
                    id: 'stage1.de1',
                    dimensionId: 'de1',
                    name: 'DE1',
                    dimensionType: 'DATA_ELEMENT',
                    programId: 'pMissing',
                    programStageId: 'stage1',
                },
            },
            programs: {},
        })

        expect(() => collectProgramDimensions(state, store)).toThrow(
            'No program found for id "pMissing"'
        )
    })

    it('throws when a layout dim is missing from the metadata store', () => {
        const state = baseState('EVENT', ['ghost'])
        const store = makeStore({})

        expect(() => collectProgramDimensions(state, store)).toThrow(
            'No dimension found for id "ghost"'
        )
    })
})

describe('convertLayoutForVisType', () => {
    const makeGetDimension = (
        records: Record<string, DimensionMetadataItem>
    ): ((id: string) => DimensionMetadataItem) =>
        createMetadataStoreStub({ dimensions: records })
            .getDimensionMetadataItemOrThrow

    const emptyLayout = (): Layout => ({ columns: [], rows: [], filters: [] })

    it('returns an empty layout and no discards for an empty input', () => {
        const result = convertLayoutForVisType({
            layout: emptyLayout(),
            targetVisType: 'PIVOT_TABLE',
            itemsByDimension: {},
            getDimension: makeGetDimension({}),
        })
        expect(result).toEqual({
            convertedLayout: emptyLayout(),
            invalidDimensionIds: [],
            emptyDimensionIds: [],
        })
    })

    describe('LINE_LIST -> PIVOT_TABLE', () => {
        it('discards program indicators in columns', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['pi', 'numericDe'],
                    rows: [],
                    filters: [],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    pi: makeDim({
                        dimensionId: 'pi',
                        dimensionType: 'PROGRAM_INDICATOR',
                    }),
                    numericDe: makeDim({
                        dimensionId: 'numericDe',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'NUMBER',
                    }),
                }),
            })
            expect(result.invalidDimensionIds).toEqual(['pi'])
            expect(result.convertedLayout.columns).toEqual([])
            expect(result.convertedLayout.rows).toEqual([])
            expect(result.convertedLayout.filters).toEqual(['numericDe'])
        })

        it('routes columns by dimension type: org unit to columns, period to rows, the rest to filters', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['stageId.ou', 'stageId.eventDate', 'textDe'],
                    rows: [],
                    filters: [],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    'stageId.ou': makeDim({
                        dimensionId: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                    }),
                    'stageId.eventDate': makeDim({
                        dimensionId: 'eventDate',
                        dimensionType: 'PERIOD',
                    }),
                    textDe: makeDim({
                        dimensionId: 'textDe',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'TEXT',
                    }),
                }),
            })
            expect(result.invalidDimensionIds).toEqual([])
            expect(result.convertedLayout.columns).toEqual(['stageId.ou'])
            expect(result.convertedLayout.rows).toEqual(['stageId.eventDate'])
            expect(result.convertedLayout.filters).toEqual(['textDe'])
        })

        it('moves aggregatable dimensions in columns to filters', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['numericDe', 'category'],
                    rows: [],
                    filters: [],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    numericDe: makeDim({
                        dimensionId: 'numericDe',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'NUMBER',
                    }),
                    category: makeDim({
                        dimensionId: 'category',
                        dimensionType: 'CATEGORY',
                    }),
                }),
            })
            expect(result.invalidDimensionIds).toEqual([])
            expect(result.convertedLayout.columns).toEqual([])
            expect(result.convertedLayout.rows).toEqual([])
            expect(result.convertedLayout.filters).toEqual([
                'numericDe',
                'category',
            ])
        })

        it('discards a program indicator sitting in filters', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['stageId.ou'],
                    rows: [],
                    filters: ['pi', 'filterDim'],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    'stageId.ou': makeDim({
                        dimensionId: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                    }),
                    pi: makeDim({
                        dimensionId: 'pi',
                        dimensionType: 'PROGRAM_INDICATOR',
                    }),
                    filterDim: makeDim({
                        dimensionId: 'filterDim',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'TEXT',
                    }),
                }),
            })
            expect(result.invalidDimensionIds).toEqual(['pi'])
            expect(result.convertedLayout.filters).toEqual(['filterDim'])
            expect(result.convertedLayout.columns).toEqual(['stageId.ou'])
        })

        it('appends demoted columns after the pre-existing filters', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['textDe'],
                    rows: [],
                    filters: ['filterDim'],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    textDe: makeDim({
                        dimensionId: 'textDe',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'TEXT',
                    }),
                    filterDim: makeDim({
                        dimensionId: 'filterDim',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'TEXT',
                    }),
                }),
            })
            expect(result.convertedLayout.filters).toEqual([
                'filterDim',
                'textDe',
            ])
        })

        it('preserves source order among multiple org unit and period dimensions', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: [
                        'programId.enrollmentOu',
                        'stageId.eventDate',
                        'stageId.ou',
                        'programId.enrollmentDate',
                    ],
                    rows: [],
                    filters: [],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    'programId.enrollmentOu': makeDim({
                        dimensionId: 'enrollmentOu',
                        dimensionType: 'ORGANISATION_UNIT',
                        programId: 'programId',
                    }),
                    'stageId.eventDate': makeDim({
                        dimensionId: 'eventDate',
                        dimensionType: 'PERIOD',
                    }),
                    'stageId.ou': makeDim({
                        dimensionId: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                    }),
                    'programId.enrollmentDate': makeDim({
                        dimensionId: 'enrollmentDate',
                        dimensionType: 'PERIOD',
                    }),
                }),
            })
            expect(result.convertedLayout.columns).toEqual([
                'programId.enrollmentOu',
                'stageId.ou',
            ])
            expect(result.convertedLayout.rows).toEqual([
                'stageId.eventDate',
                'programId.enrollmentDate',
            ])
            expect(result.convertedLayout.filters).toEqual([])
        })

        const periodAndOrgUnitDimensions = {
            ou1: makeDim({
                dimensionId: 'ou',
                dimensionType: 'ORGANISATION_UNIT',
            }),
            pe1: makeDim({ dimensionId: 'eventDate', dimensionType: 'PERIOD' }),
            pe2: makeDim({
                dimensionId: 'enrollmentDate',
                dimensionType: 'PERIOD',
            }),
        }

        it('reports empty period and org unit dimensions', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['ou1', 'pe1', 'pe2'],
                    rows: [],
                    filters: [],
                },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: { pe1: ['LAST_12_MONTHS'], ou1: [] },
                getDimension: makeGetDimension(periodAndOrgUnitDimensions),
            })
            expect(result.emptyDimensionIds).toEqual(['ou1', 'pe2'])
        })

        it('does not report empty dimensions in filters', () => {
            const result = convertLayoutForVisType({
                layout: { columns: [], rows: [], filters: ['pe1'] },
                targetVisType: 'PIVOT_TABLE',
                itemsByDimension: {},
                getDimension: makeGetDimension(periodAndOrgUnitDimensions),
            })
            expect(result.emptyDimensionIds).toEqual([])
        })
    })

    describe('PIVOT_TABLE -> LINE_LIST', () => {
        it('reports no empty dimensions', () => {
            const result = convertLayoutForVisType({
                layout: { columns: ['ou1'], rows: ['pe1'], filters: [] },
                targetVisType: 'LINE_LIST',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    ou1: makeDim({
                        dimensionId: 'ou',
                        dimensionType: 'ORGANISATION_UNIT',
                    }),
                    pe1: makeDim({
                        dimensionId: 'eventDate',
                        dimensionType: 'PERIOD',
                    }),
                }),
            })
            expect(result.emptyDimensionIds).toEqual([])
        })

        it('merges dimensions in rows into columns, appended after pre-existing columns', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['colDim'],
                    rows: ['rowDim1', 'rowDim2'],
                    filters: ['filterDim'],
                },
                targetVisType: 'LINE_LIST',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    colDim: makeDim({
                        dimensionId: 'colDim',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'NUMBER',
                    }),
                    rowDim1: makeDim({
                        dimensionId: 'rowDim1',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'NUMBER',
                    }),
                    rowDim2: makeDim({
                        dimensionId: 'rowDim2',
                        dimensionType: 'CATEGORY',
                    }),
                    filterDim: makeDim({
                        dimensionId: 'filterDim',
                        dimensionType: 'DATA_ELEMENT',
                        valueType: 'TEXT',
                    }),
                }),
            })
            expect(result.invalidDimensionIds).toEqual([])
            expect(result.convertedLayout.columns).toEqual([
                'colDim',
                'rowDim1',
                'rowDim2',
            ])
            expect(result.convertedLayout.rows).toEqual([])
            expect(result.convertedLayout.filters).toEqual(['filterDim'])
        })

        it('keeps program indicators (valid for LINE_LIST) when going PT -> LL', () => {
            const result = convertLayoutForVisType({
                layout: {
                    columns: ['pi'],
                    rows: [],
                    filters: [],
                },
                targetVisType: 'LINE_LIST',
                itemsByDimension: {},
                getDimension: makeGetDimension({
                    pi: makeDim({
                        dimensionId: 'pi',
                        dimensionType: 'PROGRAM_INDICATOR',
                    }),
                }),
            })
            expect(result.invalidDimensionIds).toEqual([])
            expect(result.convertedLayout.columns).toEqual(['pi'])
        })
    })

    it('handles a mixed discard + move + keep across all axes in one call', () => {
        const result = convertLayoutForVisType({
            layout: {
                columns: [
                    'pi',
                    'stageId.ou',
                    'stageId.eventDate',
                    'numericDe',
                    'textDe',
                ],
                rows: [],
                filters: ['filterDim'],
            },
            targetVisType: 'PIVOT_TABLE',
            itemsByDimension: {},
            getDimension: makeGetDimension({
                pi: makeDim({
                    dimensionId: 'pi',
                    dimensionType: 'PROGRAM_INDICATOR',
                }),
                'stageId.ou': makeDim({
                    dimensionId: 'ou',
                    dimensionType: 'ORGANISATION_UNIT',
                }),
                'stageId.eventDate': makeDim({
                    dimensionId: 'eventDate',
                    dimensionType: 'PERIOD',
                }),
                numericDe: makeDim({
                    dimensionId: 'numericDe',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'NUMBER',
                }),
                textDe: makeDim({
                    dimensionId: 'textDe',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'TEXT',
                }),
                filterDim: makeDim({
                    dimensionId: 'filterDim',
                    dimensionType: 'DATA_ELEMENT',
                    valueType: 'TEXT',
                }),
            }),
        })
        expect(result.invalidDimensionIds).toEqual(['pi'])
        expect(result.convertedLayout.columns).toEqual(['stageId.ou'])
        expect(result.convertedLayout.rows).toEqual(['stageId.eventDate'])
        expect(result.convertedLayout.filters).toEqual([
            'filterDim',
            'numericDe',
            'textDe',
        ])
    })
})

describe('resolveCellValueContext', () => {
    const EMPTY = { programIds: [], programStageIds: [], tetId: null }

    /* The real store is used throughout: the stub resolves no compound ids, so
     * it cannot show a stage prefix becoming a program and stage. */
    it('reads the program and stage from a stage-prefixed cell value', () => {
        const store = new MetadataStoreClass({})
        store.addMetadata({
            p1: {
                id: 'p1',
                name: 'Program 1',
                programType: 'WITH_REGISTRATION',
            },
            s1: {
                id: 's1',
                name: 'Stage 1',
                repeatable: false,
                hideDueDate: false,
                program: { id: 'p1' },
            },
            's1.de1': {
                id: 's1.de1',
                name: 'MCH Weight (g)',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'NUMBER',
            },
        })

        expect(resolveCellValueContext('s1.de1', store)).toEqual({
            programIds: ['p1'],
            programStageIds: ['s1'],
            tetId: null,
        })
    })

    /* A legacy visualization names its cell value by the bare uid, so there is
     * no prefix to resolve a program or stage from. */
    it('contributes no context for a cell value with no prefix', () => {
        const store = new MetadataStoreClass({})
        store.addMetadata({
            loadedValue: {
                id: 'loadedValue',
                name: 'MCH Weight (g)',
                dimensionType: 'DATA_ELEMENT',
                valueType: 'NUMBER',
                aggregationType: 'AVERAGE',
            },
        })

        expect(resolveCellValueContext('loadedValue', store)).toEqual(EMPTY)
    })

    /* The layout's ids throw when their metadata is missing; this one must
     * not, because it runs on every bottom bar render. */
    it('contributes no context when the cell value has no metadata', () => {
        expect(
            resolveCellValueContext('gone', new MetadataStoreClass({}))
        ).toEqual(EMPTY)
    })

    it('contributes no context when there is no cell value', () => {
        expect(
            resolveCellValueContext(undefined, new MetadataStoreClass({}))
        ).toEqual(EMPTY)
    })
})

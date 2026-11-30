import { DEFAULT_OPTIONS } from '@constants/options'
import { getInitialMetadata } from '@modules/metadata/initial-metadata'
import { MetadataStore } from '@modules/metadata/store'
import legacyEnrollmentPivotTable from '@modules/visualization/__fixtures__/round-trip/legacy/enrollment-pivot-table.json'
import legacyEventLineList from '@modules/visualization/__fixtures__/round-trip/legacy/event-line-list.json'
import legacyEventPivotTableAttribute from '@modules/visualization/__fixtures__/round-trip/legacy/event-pivot-table-attribute.json'
import legacyEventPivotTableCustomValue from '@modules/visualization/__fixtures__/round-trip/legacy/event-pivot-table-custom-value.json'
import enrollmentLineList from '@modules/visualization/__fixtures__/round-trip/saved/enrollment-line-list.json'
import enrollmentPivotTableEventAndEnrollmentOu from '@modules/visualization/__fixtures__/round-trip/saved/enrollment-pivot-table-event-and-enrollment-ou.json'
import enrollmentPivotTable from '@modules/visualization/__fixtures__/round-trip/saved/enrollment-pivot-table.json'
import eventLineListEventProgram from '@modules/visualization/__fixtures__/round-trip/saved/event-line-list-event-program.json'
import eventLineListTrackerProgram from '@modules/visualization/__fixtures__/round-trip/saved/event-line-list-tracker-program.json'
import eventPivotTableAttributeValue from '@modules/visualization/__fixtures__/round-trip/saved/event-pivot-table-attribute-value.json'
import eventPivotTableCustomValue from '@modules/visualization/__fixtures__/round-trip/saved/event-pivot-table-custom-value.json'
import eventPivotTableLegendGrouping from '@modules/visualization/__fixtures__/round-trip/saved/event-pivot-table-legend-grouping.json'
import eventPivotTableRegistrationOu from '@modules/visualization/__fixtures__/round-trip/saved/event-pivot-table-registration-ou.json'
import eventPivotTable from '@modules/visualization/__fixtures__/round-trip/saved/event-pivot-table.json'
import trackedEntityLineListOneProgram from '@modules/visualization/__fixtures__/round-trip/saved/tracked-entity-line-list-one-program.json'
import trackedEntityLineListTrackedEntityType from '@modules/visualization/__fixtures__/round-trip/saved/tracked-entity-line-list-tracked-entity-type.json'
import trackedEntityLineListTwoPrograms from '@modules/visualization/__fixtures__/round-trip/saved/tracked-entity-line-list-two-programs.json'
import persistedProperties from '@modules/visualization/__fixtures__/round-trip/schema/event-visualization-persisted-properties.json'
import {
    buildCurrentVisFromVisUiConfig,
    toCurrentVis,
} from '@modules/visualization/current-vis'
import { normalizeApiSavedVisualization } from '@modules/visualization/normalize-legacy'
import {
    getSaveableVisualization,
    getSavePayload,
} from '@modules/visualization/save'
import { areVisualizationsEquivalent } from '@modules/visualization/state'
import { getVisualizationUiConfig } from '@modules/visualization/ui-config'
import type { VisUiConfigState } from '@store/vis-ui-config-slice'
import type { ApiSavedVisualization, Layout, SavedVisualization } from '@types'
import { describe, expect, it } from 'vitest'
import { sidebarIds } from './round-trip-test-utils'
import { AXES, getSaveDiff, PROPERTY_RULES } from './save-diff'

/* Loading a saved visualization and applying the ui config derived from it
 * must give back an equivalent visualization, and deriving the ui config
 * again must give back the same ui config. Code that derives ui config from
 * an applied visualization relies on this. */

const CHILD_PROGRAMME = 'IpHINAT79UW'
const BIRTH = 'A03MvHHogjR'
const TB_PROGRAM = 'ur1Edk5Oe2n'
const LAB_MONITORING = 'EPEcjy3FWmI'
const TB_VISIT = 'ZkbAXlQUYJG'
const INPATIENT_PROGRAM = 'eBAyeGv0exc'
const INPATIENT_STAGE = 'Zj7UnCAulEk'

type RoundTripCase = {
    name: string
    fixture: unknown
    /* The layout the loaded visualization must have, written in the ids the
     * sidebar gives each dimension. */
    expectedLayout: Layout
}

const savedCases: RoundTripCase[] = [
    {
        name: 'an event line list on a tracker program',
        fixture: eventLineListTrackerProgram,
        expectedLayout: {
            columns: [
                sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou'),
                sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'eventDate'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentDate'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'programStatus'),
                sidebarIds.dataElement(BIRTH, 'UXz7xuGCEhU'),
                sidebarIds.programIndicator(CHILD_PROGRAMME, 'GxdhnY5wmHq'),
                sidebarIds.organisationUnitGroupSet('S3leNRWRV3x'),
                sidebarIds.metadata('lastUpdated'),
            ],
            rows: [],
            filters: [
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'w75KJ2mc4zz'),
            ],
        },
    },
    {
        name: 'an enrollment line list with repetitions',
        fixture: enrollmentLineList,
        expectedLayout: {
            columns: [
                sidebarIds.enrollment(TB_PROGRAM, 'enrollmentOu'),
                sidebarIds.enrollment(TB_PROGRAM, 'enrollmentDate'),
                sidebarIds.enrollment(TB_PROGRAM, 'incidentDate'),
                sidebarIds.programAttribute(TB_PROGRAM, 'VqEFza8wbwA'),
                sidebarIds.dataElement(LAB_MONITORING, 'Vk1tzSQxvOR'),
            ],
            rows: [],
            filters: [],
        },
    },
    {
        name: 'an event pivot table',
        fixture: eventPivotTable,
        expectedLayout: {
            columns: [
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'cejWyOfXge6'),
                sidebarIds.dataElement(BIRTH, 'wQLfBvPrXqq'),
            ],
            rows: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou')],
            filters: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'eventDate')],
        },
    },
    {
        /* The cell value is a data element of the Birth stage, and the same
         * data element belongs to three stages of another program, so its
         * stage is what makes the choice unambiguous. */
        name: 'an event pivot table with a cell value',
        fixture: eventPivotTableCustomValue,
        expectedLayout: {
            columns: [
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'cejWyOfXge6'),
                sidebarIds.dataElement(BIRTH, 'wQLfBvPrXqq'),
            ],
            rows: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou')],
            filters: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'eventDate')],
        },
    },
    {
        /* A tracked entity attribute as the cell value. It belongs to the
         * tracked entity type rather than to a stage, so it carries no
         * programStage and is keyed by the tet prefix instead. */
        name: 'an event pivot table with an attribute cell value',
        fixture: eventPivotTableAttributeValue,
        expectedLayout: {
            columns: [
                sidebarIds.programAttribute(TB_PROGRAM, 'spFvx9FndA4'),
                sidebarIds.dataElement(TB_VISIT, 'D7m8vpzxHDJ'),
            ],
            rows: [sidebarIds.stage(TB_PROGRAM, TB_VISIT, 'ou')],
            filters: [sidebarIds.stage(TB_PROGRAM, TB_VISIT, 'eventDate')],
        },
    },
    {
        name: 'an event pivot table with the registration org unit',
        fixture: eventPivotTableRegistrationOu,
        expectedLayout: {
            columns: [
                sidebarIds.registration('ou'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'programStatus'),
            ],
            rows: [],
            filters: [],
        },
    },
    {
        name: 'an enrollment pivot table',
        fixture: enrollmentPivotTable,
        expectedLayout: {
            columns: [
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'cejWyOfXge6'),
            ],
            rows: [sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentOu')],
            filters: [
                sidebarIds.enrollment(CHILD_PROGRAMME, 'programStatus'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentDate'),
            ],
        },
    },
    {
        name: 'an enrollment pivot table with the event and enrollment org units',
        fixture: enrollmentPivotTableEventAndEnrollmentOu,
        expectedLayout: {
            columns: [
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'cejWyOfXge6'),
            ],
            rows: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou')],
            filters: [
                sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentOu'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentDate'),
            ],
        },
    },
    {
        name: 'a tracked entity line list on one program',
        fixture: trackedEntityLineListOneProgram,
        expectedLayout: {
            columns: [
                sidebarIds.registration('ou'),
                sidebarIds.dataElement(LAB_MONITORING, 'Vk1tzSQxvOR'),
                sidebarIds.enrollment(TB_PROGRAM, 'enrollmentDate'),
                sidebarIds.stage(TB_PROGRAM, LAB_MONITORING, 'ou'),
            ],
            rows: [],
            filters: [sidebarIds.programAttribute(TB_PROGRAM, 'VqEFza8wbwA')],
        },
    },
    {
        name: 'a tracked entity line list on two programs',
        fixture: trackedEntityLineListTwoPrograms,
        expectedLayout: {
            columns: [
                sidebarIds.registration('ou'),
                sidebarIds.stage(TB_PROGRAM, LAB_MONITORING, 'ou'),
                sidebarIds.enrollment(TB_PROGRAM, 'enrollmentDate'),
                sidebarIds.dataElement(BIRTH, 'UXz7xuGCEhU'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentOu'),
                sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'eventDate'),
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'w75KJ2mc4zz'),
            ],
            rows: [],
            filters: [],
        },
    },
    {
        name: 'a tracked entity line list on a tracked entity type',
        fixture: trackedEntityLineListTrackedEntityType,
        expectedLayout: {
            columns: [
                sidebarIds.registration('ou'),
                sidebarIds.trackedEntityTypeAttribute('w75KJ2mc4zz'),
                sidebarIds.trackedEntityTypeAttribute('lZGmxYbs97q'),
                sidebarIds.metadata('created'),
                sidebarIds.organisationUnitGroupSet('S3leNRWRV3x'),
            ],
            rows: [],
            filters: [sidebarIds.trackedEntityTypeAttribute('zDhUuAYrxNC')],
        },
    },
    {
        name: 'an event line list on an event program',
        fixture: eventLineListEventProgram,
        expectedLayout: {
            columns: [
                sidebarIds.stage(INPATIENT_PROGRAM, INPATIENT_STAGE, 'ou'),
                sidebarIds.stage(
                    INPATIENT_PROGRAM,
                    INPATIENT_STAGE,
                    'eventDate'
                ),
                sidebarIds.dataElement(INPATIENT_STAGE, 'K6uUAvq500H'),
                sidebarIds.programIndicator(INPATIENT_PROGRAM, 'tUdBD1JDxpn'),
                sidebarIds.stage(
                    INPATIENT_PROGRAM,
                    INPATIENT_STAGE,
                    'eventStatus'
                ),
            ],
            rows: [],
            filters: [],
        },
    },
    {
        name: 'an event pivot table grouped by a legend set',
        fixture: eventPivotTableLegendGrouping,
        expectedLayout: {
            columns: [sidebarIds.dataElement(INPATIENT_STAGE, 'GieVkTxp4HH')],
            rows: [sidebarIds.stage(INPATIENT_PROGRAM, INPATIENT_STAGE, 'ou')],
            filters: [
                sidebarIds.stage(
                    INPATIENT_PROGRAM,
                    INPATIENT_STAGE,
                    'eventDate'
                ),
            ],
        },
    },
]

const legacyCases: RoundTripCase[] = [
    {
        name: 'a legacy event pivot table with an attribute',
        fixture: legacyEventPivotTableAttribute,
        expectedLayout: {
            columns: [
                sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'eventDate'),
                sidebarIds.programAttribute(CHILD_PROGRAMME, 'cejWyOfXge6'),
            ],
            rows: [
                sidebarIds.dataElement(BIRTH, 'wQLfBvPrXqq'),
                sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou'),
            ],
            filters: [sidebarIds.enrollment(CHILD_PROGRAMME, 'programStatus')],
        },
    },
    {
        name: 'a legacy event line list',
        fixture: legacyEventLineList,
        expectedLayout: {
            columns: [
                sidebarIds.stage(
                    INPATIENT_PROGRAM,
                    INPATIENT_STAGE,
                    'eventDate'
                ),
                sidebarIds.stage(INPATIENT_PROGRAM, INPATIENT_STAGE, 'ou'),
                sidebarIds.dataElement(INPATIENT_STAGE, 'eMyVanycQSC'),
                sidebarIds.dataElement(INPATIENT_STAGE, 'qrur9Dvnyt5'),
                sidebarIds.dataElement(INPATIENT_STAGE, 'K6uUAvq500H'),
                sidebarIds.dataElement(INPATIENT_STAGE, 'msodh3rEMJa'),
                sidebarIds.dataElement(INPATIENT_STAGE, 'oZg33kd9taw'),
                sidebarIds.dataElement(INPATIENT_STAGE, 'fWIAEtYVEGk'),
            ],
            rows: [],
            filters: [],
        },
    },
    {
        name: 'a legacy enrollment pivot table',
        fixture: legacyEnrollmentPivotTable,
        expectedLayout: {
            columns: [
                sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou'),
                sidebarIds.enrollment(CHILD_PROGRAMME, 'enrollmentDate'),
            ],
            rows: [sidebarIds.dataElement(BIRTH, 'a3kGcGDCuk6')],
            filters: [],
        },
    },
    {
        name: 'a legacy event pivot table with a custom value',
        fixture: legacyEventPivotTableCustomValue,
        expectedLayout: {
            columns: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'eventDate')],
            rows: [sidebarIds.dataElement(BIRTH, 'wQLfBvPrXqq')],
            filters: [sidebarIds.stage(CHILD_PROGRAMME, BIRTH, 'ou')],
        },
    },
]

/* The steps the app takes to load a visualization and then press Update
 * without changing anything. */
const roundTrip = (fixture: unknown) => {
    const savedVis = normalizeApiSavedVisualization(
        fixture as ApiSavedVisualization
    )
    const metadataStore = new MetadataStore(getInitialMetadata({}))
    metadataStore.setVisualizationMetadata(savedVis)

    const currentVisFromApiVis = toCurrentVis(savedVis)
    const visUiConfigFromCurrentVis = getVisualizationUiConfig(
        currentVisFromApiVis,
        metadataStore,
        DEFAULT_OPTIONS
    ) as VisUiConfigState
    const currentVisFromVisUiConfig = buildCurrentVisFromVisUiConfig({
        previousCurrentVis: currentVisFromApiVis,
        visUiConfig: visUiConfigFromCurrentVis,
        metadataStore,
    })

    return {
        currentVisFromApiVis,
        visUiConfigFromCurrentVis,
        currentVisFromVisUiConfig,
        visUiConfigFromRebuiltVis: getVisualizationUiConfig(
            currentVisFromVisUiConfig,
            metadataStore,
            DEFAULT_OPTIONS
        ),
    }
}

describe.each([...savedCases, ...legacyCases])(
    'the round trip of $name',
    ({ fixture, expectedLayout }) => {
        it('rebuilds an equivalent visualization from that ui config', () => {
            const { currentVisFromApiVis, currentVisFromVisUiConfig } =
                roundTrip(fixture)

            expect(
                areVisualizationsEquivalent(
                    currentVisFromApiVis,
                    currentVisFromVisUiConfig
                )
            ).toBe(true)
        })

        /* areVisualizationsEquivalent ignores the tracked entity type, which
         * the backend reads as marking a multi-program visualization. */
        it('rebuilds the same tracked entity type', () => {
            const { currentVisFromApiVis, currentVisFromVisUiConfig } =
                roundTrip(fixture)

            expect(currentVisFromVisUiConfig.trackedEntityType).toEqual(
                currentVisFromApiVis.trackedEntityType
            )
        })

        it('derives the same ui config from the rebuilt visualization', () => {
            const { visUiConfigFromCurrentVis, visUiConfigFromRebuiltVis } =
                roundTrip(fixture)

            expect(visUiConfigFromRebuiltVis).toEqual(visUiConfigFromCurrentVis)
        })

        it('keys the layout with the sidebar ids', () => {
            expect(roundTrip(fixture).visUiConfigFromCurrentVis.layout).toEqual(
                expectedLayout
            )
        })
    }
)

it('has a save rule for every property the server persists', () => {
    expect(Object.keys(PROPERTY_RULES).sort()).toEqual(
        persistedProperties.map(({ key }) => key).sort()
    )
})

/* Save sends the visualization rebuilt by Update, or the loaded one as it is
 * when nothing but a column-header sort changed. */
const getSavePayloads = (fixture: unknown) => {
    const savedVis = normalizeApiSavedVisualization(
        fixture as ApiSavedVisualization
    )
    const { currentVisFromApiVis, currentVisFromVisUiConfig } =
        roundTrip(fixture)
    const nameAndDescription = {
        name: savedVis.name,
        description: savedVis.description,
    }

    return {
        afterUpdate: getSavePayload(
            currentVisFromVisUiConfig as SavedVisualization,
            nameAndDescription
        ),
        asLoaded: getSavePayload(
            currentVisFromApiVis as SavedVisualization,
            nameAndDescription
        ),
    }
}

describe.each(savedCases)('saving $name', ({ fixture }) => {
    it('sends back every property it loaded, after Update', () => {
        expect(
            getSaveDiff(fixture, getSavePayloads(fixture).afterUpdate)
        ).toEqual([])
    })

    it('sends back every property it loaded, as loaded', () => {
        expect(getSaveDiff(fixture, getSavePayloads(fixture).asLoaded)).toEqual(
            []
        )
    })
})

/* A legacy visualization is saved as a copy in the current format. Its layout
 * is upgraded (see the layout tests above), the title and subtitle are hidden
 * when it had none, and the properties the app doesn't handle are not sent. */
const UPGRADED_TITLES = [
    { property: 'hideSubtitle', loaded: false, sent: true },
    { property: 'hideTitle', loaded: false, sent: true },
]

const notHandled = (property: string, loaded: unknown) => ({
    property,
    loaded,
    sent: undefined,
    finding: 'not handled by the app',
})

const legacySaveCases = [
    {
        fixture: legacyEventLineList,
        expectedDiff: [notHandled('dataType', 'EVENTS'), ...UPGRADED_TITLES],
    },
    {
        fixture: legacyEnrollmentPivotTable,
        expectedDiff: [
            notHandled('dataType', 'AGGREGATED_VALUES'),
            ...UPGRADED_TITLES,
        ],
    },
    {
        fixture: legacyEventPivotTableAttribute,
        expectedDiff: [
            notHandled('dataType', 'AGGREGATED_VALUES'),
            {
                property: 'eventStatus',
                loaded: 'ACTIVE',
                sent: undefined,
                finding: 'S2',
            },
            ...UPGRADED_TITLES,
        ],
    },
    {
        fixture: legacyEventPivotTableCustomValue,
        expectedDiff: [
            notHandled('dataType', 'AGGREGATED_VALUES'),
            ...UPGRADED_TITLES,
            {
                property: 'value',
                loaded: { id: 'UXz7xuGCEhU', programStage: undefined },
                sent: { id: 'UXz7xuGCEhU', programStage: BIRTH },
            },
        ],
    },
]

it.each(legacySaveCases)(
    'saves $fixture.name as a copy in the current format',
    ({ fixture, expectedDiff }) => {
        const diff = getSaveDiff(
            fixture,
            getSavePayloads(fixture).afterUpdate
        ).filter(({ property }) => !AXES.includes(property))

        expect(diff).toEqual(expectedDiff)
    }
)

/* Legacy pivot tables keep their single stage at the root, and the cell value
 * names none. Without the stage, analytics aggregates the data element across
 * every stage it belongs to. */
it('keys a legacy data element cell value with the root stage', () => {
    const { visUiConfigFromCurrentVis, currentVisFromVisUiConfig } = roundTrip(
        legacyEventPivotTableCustomValue
    )

    expect(visUiConfigFromCurrentVis.cellValue?.id).toBe(
        sidebarIds.dataElement(BIRTH, 'UXz7xuGCEhU')
    )
    expect(currentVisFromVisUiConfig.value?.programStage).toEqual({
        id: BIRTH,
    })
})

/* A legacy visualization is only saved as a copy, from the visualization
 * rebuilt from its ui config. */
it('saves a legacy data element cell value with the root stage', () => {
    const { currentVisFromVisUiConfig } = roundTrip(
        legacyEventPivotTableCustomValue
    )

    expect(
        getSaveableVisualization(
            currentVisFromVisUiConfig as SavedVisualization
        ).value
    ).toEqual({ id: 'UXz7xuGCEhU', programStage: { id: BIRTH } })
})

it('keeps the fixed header options from load to save', () => {
    const { visUiConfigFromCurrentVis, currentVisFromVisUiConfig } = roundTrip({
        ...eventPivotTable,
        fixColumnHeaders: true,
        fixRowHeaders: true,
    })

    expect(visUiConfigFromCurrentVis.options).toMatchObject({
        fixColumnHeaders: true,
        fixRowHeaders: true,
    })
    expect(
        getSaveableVisualization(
            currentVisFromVisUiConfig as SavedVisualization
        )
    ).toMatchObject({ fixColumnHeaders: true, fixRowHeaders: true })
})

const BO = 'O6uvpzGd5pu'
const BOMBALI = 'fdc6uOvgoji'

it('saves the event and enrollment org units with their own items', () => {
    const { currentVisFromVisUiConfig } = roundTrip(
        enrollmentPivotTableEventAndEnrollmentOu
    )
    const saveable = getSaveableVisualization(
        currentVisFromVisUiConfig as SavedVisualization
    )

    expect(saveable.rows).toEqual([
        expect.objectContaining({
            dimension: 'ou',
            programStage: { id: BIRTH },
            items: [{ id: BO }],
        }),
    ])
    expect(saveable.filters).toContainEqual(
        expect.objectContaining({
            dimension: 'enrollmentOu',
            program: { id: CHILD_PROGRAMME },
            items: [{ id: BOMBALI }],
        })
    )
})

/* The fixture keeps the enrollment org unit as `ou` with a program, the form
 * this app saved for ENROLLMENT and pivot table visualizations. */
it('loads an enrollment org unit saved as `ou` and saves it as `enrollmentOu`', () => {
    const savedVis = normalizeApiSavedVisualization(
        enrollmentPivotTable as unknown as ApiSavedVisualization
    )
    const { currentVisFromVisUiConfig } = roundTrip(enrollmentPivotTable)

    expect(savedVis.legacy).toBeUndefined()
    expect(
        getSaveableVisualization(
            currentVisFromVisUiConfig as SavedVisualization
        ).rows
    ).toEqual([
        expect.objectContaining({
            dimension: 'enrollmentOu',
            program: { id: CHILD_PROGRAMME },
        }),
    ])
})

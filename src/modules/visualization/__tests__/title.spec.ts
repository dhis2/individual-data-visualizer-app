import { MetadataStore } from '@modules/metadata/store'
import {
    getVisualizationSubtitle,
    getVisualizationTitle,
    withDisplayTitles,
} from '@modules/visualization/title'
import type {
    CurrentVisualization,
    MetadataInputMap,
    SavedVisualization,
} from '@types'
import { describe, expect, it } from 'vitest'

const PROGRAM_ID = 'prg1'
const TET_ID = 'tet1'

const buildStore = (items: MetadataInputMap = {}) => {
    const store = new MetadataStore({})
    store.addMetadata(items)
    return store
}

const buildProgram = (labels: Record<string, string> = {}) => ({
    id: PROGRAM_ID,
    name: 'Programme',
    programType: 'WITHOUT_REGISTRATION',
    ...labels,
})

const buildVis = (
    overrides: Partial<CurrentVisualization> = {}
): CurrentVisualization =>
    ({
        type: 'LINE_LIST',
        outputType: 'EVENT',
        columns: [],
        rows: [],
        filters: [],
        programDimensions: [buildProgram()],
        ...overrides,
    }) as CurrentVisualization

describe('getVisualizationTitle', () => {
    it('returns undefined when the title is hidden', () => {
        const vis = buildVis({ hideTitle: true, title: 'Ignored' })

        expect(getVisualizationTitle(vis, buildStore())).toBeUndefined()
    })

    it('returns the custom title when one is set', () => {
        const vis = buildVis({ title: 'My title' })

        expect(getVisualizationTitle(vis, buildStore())).toBe('My title')
    })

    it('returns the translated title when there is one', () => {
        const vis = buildVis({ title: 'My title' })

        expect(
            getVisualizationTitle(
                { ...vis, displayTitle: 'Min tittel' },
                buildStore()
            )
        ).toBe('Min tittel')
    })

    it('generates the title when there is a translation but no title', () => {
        const vis = buildVis({ title: undefined })

        expect(
            getVisualizationTitle(
                { ...vis, displayTitle: 'Min tittel' },
                buildStore()
            )
        ).toBe('Events')
    })

    it('treats a whitespace-only title as absent and generates instead', () => {
        const vis = buildVis({ title: '   ' })

        expect(getVisualizationTitle(vis, buildStore())).toBe('Events')
    })

    it('generates the bare plural when the program has no custom labels', () => {
        expect(getVisualizationTitle(buildVis(), buildStore())).toBe('Events')
        expect(
            getVisualizationTitle(
                buildVis({ type: 'PIVOT_TABLE' }),
                buildStore()
            )
        ).toBe('Events')
    })

    it('prefers the plural event label for both visualization types', () => {
        const store = buildStore()
        const programDimensions = [
            buildProgram({
                displayEventLabel: 'visit',
                displayEventsLabel: 'Visits',
            }),
        ] as CurrentVisualization['programDimensions']

        expect(
            getVisualizationTitle(buildVis({ programDimensions }), store)
        ).toBe('Visits')
        expect(
            getVisualizationTitle(
                buildVis({ type: 'PIVOT_TABLE', programDimensions }),
                store
            )
        ).toBe('Visits')
    })

    it('falls back to the singular event label with per-type wording', () => {
        const store = buildStore()
        const programDimensions = [
            buildProgram({
                displayEventLabel: 'Visit',
            }),
        ] as CurrentVisualization['programDimensions']

        expect(
            getVisualizationTitle(buildVis({ programDimensions }), store)
        ).toBe('Visit list')
        expect(
            getVisualizationTitle(
                buildVis({ type: 'PIVOT_TABLE', programDimensions }),
                store
            )
        ).toBe('Visit count')
    })

    it('uses the enrollment labels for enrollment output', () => {
        const store = buildStore()
        const programDimensions = [
            buildProgram({
                displayEnrollmentLabel: 'Pregnancy',
            }),
        ] as CurrentVisualization['programDimensions']

        expect(
            getVisualizationTitle(
                buildVis({ outputType: 'ENROLLMENT', programDimensions }),
                store
            )
        ).toBe('Pregnancy list')
        expect(
            getVisualizationTitle(
                buildVis({
                    outputType: 'ENROLLMENT',
                    type: 'PIVOT_TABLE',
                    programDimensions,
                }),
                store
            )
        ).toBe('Pregnancy count')
    })

    it('prefers the plural enrollment label', () => {
        const store = buildStore()
        const programDimensions = [
            buildProgram({
                displayEnrollmentLabel: 'Pregnancy',
                displayEnrollmentsLabel: 'Pregnancies',
            }),
        ] as CurrentVisualization['programDimensions']

        expect(
            getVisualizationTitle(
                buildVis({ outputType: 'ENROLLMENT', programDimensions }),
                store
            )
        ).toBe('Pregnancies')
    })

    it('generates Enrollments when the program has no enrollment labels', () => {
        expect(
            getVisualizationTitle(
                buildVis({ outputType: 'ENROLLMENT' }),
                buildStore()
            )
        ).toBe('Enrollments')
    })

    it('uses the tracked entity type plural label when present', () => {
        const store = buildStore({
            [TET_ID]: {
                id: TET_ID,
                name: 'Person',
                displayTrackedEntityTypesLabel: 'Patients',
            },
        })
        const vis = buildVis({
            outputType: 'TRACKED_ENTITY_INSTANCE',
            trackedEntityType: { id: TET_ID, name: 'Person' },
        })

        expect(getVisualizationTitle(vis, store)).toBe('Patients')
    })

    it('falls back to the tracked entity type name with per-type wording', () => {
        const store = buildStore({ [TET_ID]: { id: TET_ID, name: 'Patient' } })
        const vis = buildVis({
            outputType: 'TRACKED_ENTITY_INSTANCE',
            trackedEntityType: { id: TET_ID, name: 'Patient' },
        })

        expect(getVisualizationTitle(vis, store)).toBe('Patient list')
        expect(
            getVisualizationTitle({ ...vis, type: 'PIVOT_TABLE' }, store)
        ).toBe('Patient count')
    })

    it('throws when the tracked entity type is unknown to the metadata store', () => {
        const vis = buildVis({
            outputType: 'TRACKED_ENTITY_INSTANCE',
            trackedEntityType: { id: 'missing', name: 'Person' },
        })

        expect(() => getVisualizationTitle(vis, buildStore())).toThrow()
    })

    it('replaces the output-type title with the custom value on a pivot', () => {
        const store = buildStore({
            de1: {
                id: 'de1',
                name: 'MCH Apgar score',
                dimensionType: 'DATA_ELEMENT',
                aggregationType: 'SUM',
            },
        })
        const vis = buildVis({
            type: 'PIVOT_TABLE',
            value: { id: 'de1' },
            aggregationType: 'AVERAGE',
        })

        expect(getVisualizationTitle(vis, store)).toBe(
            'MCH Apgar score · Average'
        )
    })

    it("names the value item's own aggregation type for DEFAULT", () => {
        const store = buildStore({
            de1: {
                id: 'de1',
                name: 'MCH Apgar score',
                dimensionType: 'DATA_ELEMENT',
                aggregationType: 'SUM',
            },
        })
        const vis = buildVis({
            type: 'PIVOT_TABLE',
            value: { id: 'de1' },
            aggregationType: 'DEFAULT',
        })

        expect(getVisualizationTitle(vis, store)).toBe('MCH Apgar score · Sum')
    })

    it('names an attribute value found under the tracked entity type', () => {
        const store = buildStore({
            [TET_ID]: { id: TET_ID, name: 'Person' },
            [`${TET_ID}.attr1`]: {
                id: `${TET_ID}.attr1`,
                name: 'Weight in kg',
                dimensionType: 'PROGRAM_ATTRIBUTE',
                aggregationType: 'NONE',
            },
        })
        const vis = buildVis({
            type: 'PIVOT_TABLE',
            programDimensions: [
                {
                    ...buildProgram(),
                    programType: 'WITH_REGISTRATION',
                    trackedEntityType: { id: TET_ID },
                },
            ] as CurrentVisualization['programDimensions'],
            value: { id: 'attr1' },
            aggregationType: 'DEFAULT',
        })

        expect(getVisualizationTitle(vis, store)).toBe('Weight in kg · Average')
    })

    it('ignores a custom value that is missing its aggregation type', () => {
        const store = buildStore({
            de1: {
                id: 'de1',
                name: 'MCH Apgar score',
                dimensionType: 'DATA_ELEMENT',
                aggregationType: 'SUM',
            },
        })
        const vis = buildVis({ type: 'PIVOT_TABLE', value: { id: 'de1' } })

        expect(getVisualizationTitle(vis, store)).toBe('Events')
    })

    it('throws when the custom value item is unknown to the metadata store', () => {
        const vis = buildVis({
            type: 'PIVOT_TABLE',
            value: { id: 'missing' },
            aggregationType: 'AVERAGE',
        })

        expect(() => getVisualizationTitle(vis, buildStore())).toThrow()
    })

    it('ignores a custom value on a line list', () => {
        const store = buildStore({
            de1: {
                id: 'de1',
                name: 'MCH Apgar score',
                dimensionType: 'DATA_ELEMENT',
                aggregationType: 'SUM',
            },
        })
        const vis = buildVis({
            value: { id: 'de1' },
            aggregationType: 'AVERAGE',
        })

        expect(getVisualizationTitle(vis, store)).toBe('Events')
    })

    it('falls back to the bare plural when there is no program', () => {
        const vis = buildVis({ programDimensions: [] })

        expect(getVisualizationTitle(vis, buildStore())).toBe('Events')
    })
})

describe('getVisualizationSubtitle', () => {
    it('returns the subtitle', () => {
        expect(getVisualizationSubtitle(buildVis({ subtitle: 'Sub' }))).toBe(
            'Sub'
        )
    })

    it('returns the translated subtitle when there is one', () => {
        expect(
            getVisualizationSubtitle({
                ...buildVis({ subtitle: 'Sub' }),
                displaySubtitle: 'Undertittel',
            })
        ).toBe('Undertittel')
    })

    it('returns no subtitle when there is a translation but no subtitle', () => {
        expect(
            getVisualizationSubtitle({
                ...buildVis({ subtitle: undefined }),
                displaySubtitle: 'Undertittel',
            })
        ).toBeUndefined()
    })
})

describe('withDisplayTitles', () => {
    const translatedVis = {
        title: 'My title',
        displayTitle: 'Min tittel',
        subtitle: 'Sub',
        displaySubtitle: 'Undertittel',
    } as SavedVisualization

    const untranslatedVis = {
        title: 'My title',
        displayTitle: 'My title',
        subtitle: 'Sub',
        displaySubtitle: 'Sub',
    } as SavedVisualization

    it('adds the translations of the saved title and subtitle', () => {
        const vis = buildVis({ title: 'My title', subtitle: 'Sub' })

        expect(withDisplayTitles(vis, translatedVis)).toMatchObject({
            displayTitle: 'Min tittel',
            displaySubtitle: 'Undertittel',
        })
    })

    it('keeps the translations when the title and subtitle are edited', () => {
        const vis = buildVis({ title: 'Edited', subtitle: 'Edited sub' })

        expect(withDisplayTitles(vis, translatedVis)).toMatchObject({
            displayTitle: 'Min tittel',
            displaySubtitle: 'Undertittel',
        })
    })

    it('follows an edited title and subtitle that have no translation', () => {
        const vis = buildVis({ title: 'Edited', subtitle: 'Edited sub' })

        expect(withDisplayTitles(vis, untranslatedVis)).toMatchObject({
            displayTitle: 'Edited',
            displaySubtitle: 'Edited sub',
        })
    })

    it('follows the title and subtitle of an unsaved visualization', () => {
        const vis = buildVis({ title: 'My title', subtitle: 'Sub' })

        expect(withDisplayTitles(vis, {})).toMatchObject({
            displayTitle: 'My title',
            displaySubtitle: 'Sub',
        })
    })
})

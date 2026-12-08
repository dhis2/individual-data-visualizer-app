import { Analytics } from '@dhis2/analytics'
import type { CurrentVisualization } from '@types'
import { describe, it, expect } from 'vitest'
import { getAdaptedVisualization } from './query-tools-line-list'

describe('splitTrackedEntityPeriods', () => {
    const PID = 'IpHINAT79UW'
    const SID = 'ZzYYXq4fJie'

    const buildVis = (
        dim: Record<string, unknown>,
        {
            axis = 'columns',
            outputType = 'TRACKED_ENTITY_INSTANCE',
        }: {
            axis?: 'columns' | 'rows' | 'filters'
            outputType?: string
        } = {}
    ) =>
        ({
            type: 'LINE_LIST',
            outputType,
            columns: [],
            rows: [],
            filters: [],
            programDimensions: [{ id: PID }],
            [axis]: [dim],
        }) as unknown as CurrentVisualization

    const twoPeriods = [{ id: '2025' }, { id: '2026' }]

    const buildUrl = (vis: CurrentVisualization) =>
        decodeURIComponent(
            new (Analytics.getAnalytics({} as never).request)()
                .fromVisualization(
                    getAdaptedVisualization(vis).adaptedVisualization
                )
                .buildUrl()
        )

    it.each([
        ['enrollmentDate', 'ENROLLMENT_DATE'],
        ['incidentDate', 'INCIDENT_DATE'],
    ])('sends one %s dimension per period', (dimension, wireName) => {
        const vis = buildVis({
            dimension,
            program: { id: PID },
            items: twoPeriods,
        })

        expect(buildUrl(vis)).toContain(
            `dimension=${PID}.${wireName}:2025&dimension=${PID}.${wireName}:2026`
        )
    })

    it.each([
        ['eventDate', 'EVENT_DATE'],
        ['scheduledDate', 'SCHEDULED_DATE'],
    ])('sends one stage %s dimension per period', (dimension, wireName) => {
        const vis = buildVis({
            dimension,
            program: { id: PID },
            programStage: { id: SID },
            items: twoPeriods,
        })

        expect(buildUrl(vis)).toContain(
            `dimension=${SID}.${wireName}:2025&dimension=${SID}.${wireName}:2026`
        )
    })

    it.each([
        ['lastUpdated', 'LAST_UPDATED'],
        ['created', 'CREATED'],
    ])('sends one %s dimension per period', (dimension, wireName) => {
        const vis = buildVis({ dimension, items: twoPeriods })

        expect(buildUrl(vis)).toContain(
            `dimension=${wireName}:2025&dimension=${wireName}:2026`
        )
    })

    it('sends one period per repetition and period of a stage date', () => {
        const vis = buildVis({
            dimension: 'eventDate',
            programStage: { id: SID },
            items: twoPeriods,
            repetition: { indexes: [0, -1] },
        })

        expect(buildUrl(vis)).toContain(
            [
                `dimension=${SID}[0].EVENT_DATE:2025`,
                `dimension=${SID}[0].EVENT_DATE:2026`,
                `dimension=${SID}[-1].EVENT_DATE:2025`,
                `dimension=${SID}[-1].EVENT_DATE:2026`,
            ].join('&')
        )
    })

    it('sends one filter per period', () => {
        const vis = buildVis(
            {
                dimension: 'enrollmentDate',
                program: { id: PID },
                items: twoPeriods,
            },
            { axis: 'filters' }
        )

        expect(
            getAdaptedVisualization(vis).adaptedVisualization.filters
        ).toEqual([
            expect.objectContaining({
                dimension: `${PID}.ENROLLMENT_DATE:2025`,
                items: [],
            }),
            expect.objectContaining({
                dimension: `${PID}.ENROLLMENT_DATE:2026`,
                items: [],
            }),
        ])
    })

    it('sends a single period as an item', () => {
        const vis = buildVis({ dimension: 'created', items: [{ id: '2025' }] })

        expect(buildUrl(vis)).toContain('dimension=CREATED:2025')
    })

    it('sends the items of a dimension that is not a date together', () => {
        const vis = buildVis({
            dimension: 'programStatus',
            program: { id: PID },
            items: [{ id: 'ACTIVE' }, { id: 'COMPLETED' }],
        })

        expect(buildUrl(vis)).toContain(
            `dimension=${PID}.PROGRAM_STATUS:ACTIVE;COMPLETED`
        )
    })

    it.each(['EVENT', 'ENROLLMENT'])(
        'sends the periods together in an %s line list',
        (outputType) => {
            const vis = buildVis(
                {
                    dimension: 'eventDate',
                    programStage: { id: SID },
                    items: twoPeriods,
                },
                { outputType }
            )

            expect(buildUrl(vis)).toContain(
                `dimension=${SID}.EVENT_DATE:2025;2026`
            )
        }
    )
})

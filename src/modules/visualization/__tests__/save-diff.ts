import deepEqual from 'deep-equal'

/* What happens on save to each property the server persists and lets clients
 * write (`/api/schemas/eventVisualization`, the same 93 on 2.43 and 2.44). The
 * keys are the JSON names a GET returns. */
type PropertyRule =
    /* The app loads the property and must send the same value back. */
    | { kind: 'sent' }
    /* The server rebuilds it from the columns, rows, filters and cell value
     * the app sends. */
    | { kind: 'fromLayout' }
    | { kind: 'server'; reason: string }
    | { kind: 'dropped'; reason: string }
    /* A loss already reported, named by its finding. */
    | { kind: 'knownLoss'; finding: string }
    /* The app neither loads nor sends it: a value another app set is not
     * sent back. */
    | { kind: 'notHandled' }

const SENT: PropertyRule = { kind: 'sent' }
const FROM_LAYOUT: PropertyRule = { kind: 'fromLayout' }
const NOT_HANDLED: PropertyRule = { kind: 'notHandled' }

export const PROPERTY_RULES: Record<string, PropertyRule> = {
    aggregationType: SENT,
    attributeDimensions: FROM_LAYOUT,
    attributeValueDimension: FROM_LAYOUT,
    attributeValues: NOT_HANDLED,
    baseLineLabel: NOT_HANDLED,
    baseLineValue: SENT,
    categoryDimensions: FROM_LAYOUT,
    categoryOptionGroupSetDimensions: FROM_LAYOUT,
    code: NOT_HANDLED,
    colSubTotals: SENT,
    colTotals: SENT,
    collapseDataDimensions: NOT_HANDLED,
    columnDimensions: FROM_LAYOUT,
    completedOnly: SENT,
    created: { kind: 'server', reason: 'set by the server' },
    createdBy: { kind: 'server', reason: 'set by the server' },
    cumulativeValues: SENT,
    dataElementDimensions: FROM_LAYOUT,
    dataElementValueDimension: FROM_LAYOUT,
    dataType: NOT_HANDLED,
    description: SENT,
    digitGroupSeparator: SENT,
    displayDensity: SENT,
    domainAxisLabel: NOT_HANDLED,
    endDate: FROM_LAYOUT,
    eventStatus: { kind: 'knownLoss', finding: 'S2' },
    favorites: { kind: 'knownLoss', finding: 'S6' },
    filterDimensions: FROM_LAYOUT,
    fixColumnHeaders: SENT,
    fixRowHeaders: SENT,
    fontSize: SENT,
    hideEmptyColumns: { kind: 'knownLoss', finding: 'S3' },
    hideEmptyRowItems: SENT,
    hideEmptyRows: SENT,
    hideLegend: NOT_HANDLED,
    hideNaData: SENT,
    hideSubtitle: SENT,
    hideTitle: SENT,
    id: SENT,
    interpretations: {
        kind: 'server',
        reason: 'written through the interpretations API',
    },
    itemOrganisationUnitGroups: FROM_LAYOUT,
    lastUpdated: { kind: 'server', reason: 'set by the server' },
    lastUpdatedBy: { kind: 'server', reason: 'set by the server' },
    legacy: {
        kind: 'dropped',
        reason: 'a legacy visualization is saved in the current format',
    },
    legend: SENT,
    name: SENT,
    noSpaceBetweenColumns: SENT,
    orgUnitField: {
        kind: 'dropped',
        reason: 'turned into an org unit filter on load',
    },
    organisationUnitGroupSetDimensions: FROM_LAYOUT,
    organisationUnitLevels: FROM_LAYOUT,
    organisationUnits: FROM_LAYOUT,
    outputType: SENT,
    percentStackedValues: SENT,
    periods: FROM_LAYOUT,
    program: FROM_LAYOUT,
    programIndicatorDimensions: FROM_LAYOUT,
    programStage: FROM_LAYOUT,
    programStageValueDimension: FROM_LAYOUT,
    programStatus: {
        kind: 'dropped',
        reason: 'turned into an enrollment status filter on load',
    },
    rangeAxisDecimals: NOT_HANDLED,
    rangeAxisLabel: NOT_HANDLED,
    rangeAxisMaxValue: NOT_HANDLED,
    rangeAxisMinValue: NOT_HANDLED,
    rangeAxisSteps: NOT_HANDLED,
    rawPeriods: FROM_LAYOUT,
    regressionType: SENT,
    repetitions: FROM_LAYOUT,
    rowDimensions: FROM_LAYOUT,
    rowSubTotals: SENT,
    rowTotals: SENT,
    sharing: {
        kind: 'server',
        reason: 'saved with skipSharing, written through the sharing API',
    },
    showData: SENT,
    showDimensionLabels: SENT,
    showHierarchy: SENT,
    simpleDimensions: FROM_LAYOUT,
    skipRounding: SENT,
    sortOrder: SENT,
    sorting: SENT,
    startDate: FROM_LAYOUT,
    subscribers: {
        kind: 'server',
        reason: 'Save sends the list it fetches just before, Save as an empty one',
    },
    subtitle: SENT,
    targetLineLabel: NOT_HANDLED,
    targetLineValue: SENT,
    timeField: { kind: 'knownLoss', finding: 'S1' },
    title: SENT,
    topLimit: SENT,
    trackedEntityType: SENT,
    translations: {
        kind: 'server',
        reason: 'saved with skipTranslations, written through the translations API',
    },
    type: SENT,
    userOrgUnitType: NOT_HANDLED,
    userOrganisationUnit: FROM_LAYOUT,
    userOrganisationUnitChildren: FROM_LAYOUT,
    userOrganisationUnitGrandChildren: FROM_LAYOUT,
}

/* The value a GET returns for a property the server got no value for, as seen
 * in the saved fixtures. An empty title, subtitle or description is left out of
 * the response, where the app keeps an empty string. An empty list has nothing
 * to lose. */
const SERVER_DEFAULTS: Record<string, unknown> = {
    aggregationType: 'DEFAULT',
    colSubTotals: false,
    colTotals: false,
    collapseDataDimensions: false,
    completedOnly: false,
    cumulativeValues: false,
    description: '',
    displayDensity: 'NORMAL',
    fixColumnHeaders: false,
    fixRowHeaders: false,
    fontSize: 'NORMAL',
    hideEmptyColumns: false,
    hideEmptyRowItems: 'NONE',
    hideEmptyRows: false,
    hideLegend: false,
    hideNaData: false,
    hideSubtitle: false,
    hideTitle: false,
    noSpaceBetweenColumns: false,
    percentStackedValues: false,
    regressionType: 'LINEAR',
    rowSubTotals: false,
    rowTotals: false,
    showData: false,
    showDimensionLabels: false,
    showHierarchy: false,
    skipRounding: false,
    sortOrder: 0,
    sorting: [],
    subtitle: '',
    title: '',
    topLimit: 0,
}

type Json = Record<string, unknown>

/* Strict, so a value saved as text and loaded as a number is a difference. */
const isEqual = (a: unknown, b: unknown) => deepEqual(a, b, { strict: true })

const isUnset = (key: string, value: unknown): boolean =>
    value === undefined ||
    value === null ||
    (Array.isArray(value) && value.length === 0) ||
    (key in SERVER_DEFAULTS && isEqual(value, SERVER_DEFAULTS[key]))

const idOf = (value: unknown): string | undefined =>
    (value as { id?: string } | undefined)?.id

/* References are saved by id: the names a GET adds are not stored. */
const comparableValue = (key: string, value: unknown): unknown => {
    if (key === 'trackedEntityType') {
        return idOf(value)
    }
    if (key === 'legend' && value) {
        const { set, strategy, style, showKey } = value as Json
        return { set: idOf(set), strategy, style, showKey }
    }
    return value
}

/* What the server stores for one dimension. `dimensionType` and `valueType`
 * are not persisted, option and legend sets are stored by reference, and a
 * repetition stores its indexes. The server returns an empty item list for a
 * dimension without items. */
const comparableDimension = (dimension: Json) => {
    const repetition = dimension.repetition as { indexes?: number[] }
    const items = (dimension.items as Array<{ id: string }> | undefined) ?? []

    return Object.fromEntries(
        Object.entries({
            dimension: dimension.dimension,
            program: idOf(dimension.program),
            programStage: idOf(dimension.programStage),
            filter: dimension.filter,
            legendSet: idOf(dimension.legendSet),
            optionSet: idOf(dimension.optionSet),
            items: items.map(({ id }) => id),
            repetition: repetition?.indexes?.length
                ? repetition.indexes
                : undefined,
        }).filter(([, value]) => value !== undefined)
    )
}

/* An enrollment org unit saved as `ou` with a program and no stage is loaded
 * and saved as `enrollmentOu` (see "Org unit scopes" in CLAUDE.md). */
const expectedAfterSave = (dimension: Json): Json =>
    dimension.dimension === 'ou' && dimension.program && !dimension.programStage
        ? { ...dimension, dimension: 'enrollmentOu' }
        : dimension

const comparableCellValue = (value: unknown) =>
    value
        ? {
              id: idOf(value),
              programStage: idOf((value as Json).programStage),
          }
        : undefined

export type SaveDiffEntry = {
    property: string
    loaded: unknown
    sent: unknown
    /* The known finding or reason that explains the difference, if any. */
    finding?: string
}

export const AXES: ReadonlyArray<string> = ['columns', 'rows', 'filters']

const ORG_UNIT_DIMENSIONS = new Set(['ou', 'enrollmentOu', 'registrationOu'])

type LevelByUid = Record<string, number>

/* The server stores an org unit dimension's levels by number and returns its
 * items grouped by kind, whatever order they were sent in (observation O1). */
const normalizeOrgUnitItems =
    (levelByUid: LevelByUid) => (dimension: Record<string, unknown>) => {
        if (!ORG_UNIT_DIMENSIONS.has(dimension.dimension as string)) {
            return dimension
        }
        const items = (dimension.items as string[]).map((id) => {
            const level = levelByUid[id.replace(/^LEVEL-/, '')]
            return id.startsWith('LEVEL-') && level ? `LEVEL-${level}` : id
        })
        return { ...dimension, items: items.sort() }
    }

const getAxisDiff = (
    loaded: Json,
    sent: Json,
    levelByUid: LevelByUid
): SaveDiffEntry[] =>
    AXES.flatMap((axis) => {
        const loadedAxis = ((loaded[axis] as Json[] | undefined) ?? []).map(
            (dimension) =>
                comparableDimension(expectedAfterSave(dimension as Json))
        )
        const sentAxis = ((sent[axis] as Json[] | undefined) ?? []).map(
            (dimension) => comparableDimension(dimension)
        )
        if (isEqual(loadedAxis, sentAxis)) {
            return []
        }
        const normalize = normalizeOrgUnitItems(levelByUid)
        const isOrgUnitNormalization = isEqual(
            loadedAxis.map(normalize),
            sentAxis.map(normalize)
        )
        return [
            {
                property: axis,
                loaded: loadedAxis,
                sent: sentAxis,
                finding: isOrgUnitNormalization ? 'O1' : undefined,
            },
        ]
    })

const getPropertyDiff = (
    property: string,
    loaded: Json,
    sent: Json
): SaveDiffEntry[] => {
    const loadedValue = loaded[property]
    const sentValue = sent[property]

    if (isUnset(property, loadedValue) && isUnset(property, sentValue)) {
        return []
    }
    if (
        isEqual(
            comparableValue(property, loadedValue),
            comparableValue(property, sentValue)
        )
    ) {
        return []
    }

    return [
        {
            property,
            loaded: loadedValue,
            sent: sentValue,
            finding: getFinding(property, loadedValue, sentValue),
        },
    ]
}

const getFinding = (
    property: string,
    loadedValue: unknown,
    sentValue: unknown
): string | undefined => {
    const rule = PROPERTY_RULES[property]
    /* The Sort order list stores text, the server returns a number. */
    if (property === 'sortOrder' && String(loadedValue) === String(sentValue)) {
        return 'T1'
    }
    if (rule.kind === 'knownLoss') {
        return rule.finding
    }
    if (rule.kind === 'notHandled') {
        return 'not handled by the app'
    }
    return undefined
}

/* Every difference between a visualization as a GET returned it and the
 * payload the app sends back for it, after the differences listed above. A
 * property the server rebuilds or manages is left to the layout comparison
 * and to the server. */
export const getSaveDiff = (
    loaded: unknown,
    sent: unknown,
    {
        orgUnitLevels = [],
    }: { orgUnitLevels?: Array<{ id: string; level: number }> } = {}
): SaveDiffEntry[] => {
    const loadedJson = loaded as Json
    const sentJson = sent as Json
    const levelByUid = Object.fromEntries(
        orgUnitLevels.map(({ id, level }) => [id, level])
    )

    const propertyDiff = Object.entries(PROPERTY_RULES)
        .filter(([, rule]) =>
            ['sent', 'knownLoss', 'notHandled'].includes(rule.kind)
        )
        .flatMap(([property]) =>
            getPropertyDiff(property, loadedJson, sentJson)
        )

    const loadedValue = comparableCellValue(loadedJson.value)
    const sentValue = comparableCellValue(sentJson.value)
    const valueDiff = isEqual(loadedValue, sentValue)
        ? []
        : [{ property: 'value', loaded: loadedValue, sent: sentValue }]

    return [
        ...propertyDiff,
        ...getAxisDiff(loadedJson, sentJson, levelByUid),
        ...valueDiff,
    ]
}

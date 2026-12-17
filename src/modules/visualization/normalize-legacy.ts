import { replaceUnsupportedAggregationType } from '@modules/dimension/aggregation-type'
import { getCellValueItem } from '@modules/dimension/cell-value'
import { dropInvalidGrouping } from '@modules/dimension/grouping'
import {
    CONTEXTLESS_DIMENSION_TYPES,
    ENROLLMENT_SCOPED_DIMENSION_IDS,
    META_DIMENSION_IDS,
    DROPPED_LEGACY_DIMENSIONS,
} from '@modules/dimension/ids'
import {
    KNOWN_TIME_FIELD_VALUES,
    outputTypeTimeDimensionMap,
    timeFieldTimeDimensionMap,
} from '@modules/dimension/time'
import { isPopulatedLegendOption } from '@modules/options'
import { isPopulatedString } from '@modules/utils/guards'
import { normalizeSavedSorting } from '@modules/visualization/sorting'
import type {
    ApiSavedVisualization,
    DimensionId,
    DimensionRecord,
    OutputType,
    SavedVisualization,
} from '@types'

/* Dimension types whose values are not bound to any program or stage —
 * program indicators and tracked entity attributes are owned by a program
 * in the metadata model but their analytics IDs are plain (never carry
 * program/stage prefixes). Combined with CONTEXTLESS_DIMENSION_TYPES (eg.
 * organisation unit group sets), this is the set we must never decorate
 * with the legacy top-level program/programStage refs. */
const NO_CONTEXT_DIMENSION_TYPES: ReadonlySet<string> = new Set([
    'PROGRAM_INDICATOR',
    'PROGRAM_ATTRIBUTE',
    ...CONTEXTLESS_DIMENSION_TYPES,
])

/* Old dimension IDs (created by the legacy event-visualizer / Event Reports
 * app) mapped onto the canonical IDs this app and the backend analytics API
 * use. `createdDate` is a genuine persisted alias of `created`; the other two
 * are normalised defensively (the backend never persists them). */
const LEGACY_DIMENSION_ID_RENAMES: Record<string, DimensionId> = {
    createdDate: 'created',
    completedDate: 'completed',
    lastUpdatedOn: 'lastUpdated',
}

/* The top-level source context the per-dimension steps read while normalising.
 * It is not part of the output vis — the legacy top-level program/programStage
 * and timeField are consumed here and dropped from the result. */
type LegacyDimensionContext = {
    outputType: OutputType | undefined
    timeField: string | undefined
    programRef: { id: string } | undefined
    stageRef: { id: string } | undefined
}

// Legacy line-listing stored the period as a bare `pe`; turn it into the
// concrete time dimension the app uses.
const materializeLegacyPeDimension = (
    dim: DimensionRecord,
    context: LegacyDimensionContext,
    vis: SavedVisualization
): DimensionRecord => {
    if (dim.dimension !== 'pe') {
        return dim
    }
    const targetDim =
        (context.timeField && timeFieldTimeDimensionMap[context.timeField]) ||
        (context.outputType && outputTypeTimeDimensionMap[context.outputType])
    if (!targetDim) {
        return dim
    }
    vis.legacy = true
    return { ...dim, dimension: targetDim, dimensionType: 'PERIOD' }
}

const renameLegacyDimensionId = (
    dim: DimensionRecord,
    vis: SavedVisualization
): DimensionRecord => {
    const renamed = LEGACY_DIMENSION_ID_RENAMES[dim.dimension]
    if (!renamed) {
        return dim
    }
    vis.legacy = true
    return { ...dim, dimension: renamed }
}

// Meta dims, contextless dim types, program indicators and tracked entity
// attributes don't carry program/stage context.
const dimensionTakesNoProgramContext = (dim: DimensionRecord): boolean =>
    META_DIMENSION_IDS.has(dim.dimension) ||
    (typeof dim.dimensionType === 'string' &&
        NO_CONTEXT_DIMENSION_TYPES.has(dim.dimensionType))

// Propagate the old event-visualizer top-level program/programStage onto a
// dimension that doesn't carry them. Enrollment-scoped IDs are tied to the
// program, not a stage, so they get program only. This doesn't flip `legacy`:
// the top-level program/programStage presence already seeded it.
const applyProgramStageContext = (
    dim: DimensionRecord,
    { programRef, stageRef }: LegacyDimensionContext
): DimensionRecord => {
    let out = dim
    if (programRef && !out.program) {
        out = { ...out, program: programRef }
    }
    const skipStageRef = ENROLLMENT_SCOPED_DIMENSION_IDS.has(out.dimension)
    if (!skipStageRef && stageRef && !out.programStage) {
        out = { ...out, programStage: stageRef }
    }
    return out
}

/* An `ou` with a program and no stage is the enrollment org unit. Line
 * Listing saves it this way in a tracked entity line list, and as a bare `ou`
 * with a top-level program in event and enrollment line lists, which
 * applyProgramStageContext turns into this shape. Line Listing does not know
 * `enrollmentOu`, so the rename marks the vis legacy. */
const upgradeEnrollmentOu = (
    dim: DimensionRecord,
    vis: SavedVisualization
): DimensionRecord => {
    if (dim.dimension !== 'ou' || !dim.program?.id || dim.programStage) {
        return dim
    }
    vis.legacy = true
    return { ...dim, dimension: 'enrollmentOu' }
}

/* In a tracked entity line list the Line Listing app saves the items of a
 * program's period and status dimensions as `programId.itemId`
 * (`IpHINAT79UW.LAST_12_MONTHS`, `IpHINAT79UW.ACTIVE`). Analytics takes that
 * form in the request parameters that app uses (`enrollmentDate=`), and
 * rejects it inside `dimension=` (E7135), which is how this app requests
 * every dimension. The program stays on the dimension, so the item loses
 * nothing with its prefix. This app saves the plain item, which the Line
 * Listing app can't request, so the rewrite flips `legacy`. */
const stripProgramPrefixFromItems = (
    dim: DimensionRecord,
    vis: SavedVisualization
): DimensionRecord => {
    const prefix = dim.program?.id ? `${dim.program.id}.` : undefined
    if (!prefix || !dim.items?.some((item) => item.id?.startsWith(prefix))) {
        return dim
    }
    vis.legacy = true
    return {
        ...dim,
        items: dim.items.map((item) =>
            item.id?.startsWith(prefix)
                ? { ...item, id: item.id.slice(prefix.length) }
                : item
        ),
    }
}

/* Normalise one dimension, in order: materialise a legacy `pe`, rename old IDs,
 * then — unless the dim takes no program/stage context — propagate top-level
 * program/programStage, rename an enrollment `ou` and strip the program prefix
 * from the items. The rename runs before the context check so a meta dim
 * renamed from a legacy ID (e.g. `createdDate` → `created`) is recognised as
 * context-free. Steps flip `vis.legacy` as they upgrade the shape. */
const normalizeLegacyDimension = (
    dim: DimensionRecord,
    context: LegacyDimensionContext,
    vis: SavedVisualization
): DimensionRecord => {
    const renamed = renameLegacyDimensionId(
        materializeLegacyPeDimension(dim, context, vis),
        vis
    )
    if (dimensionTakesNoProgramContext(renamed)) {
        return renamed
    }
    return stripProgramPrefixFromItems(
        upgradeEnrollmentOu(applyProgramStageContext(renamed, context), vis),
        vis
    )
}

/* Older apps save some filters as top-level fields holding a single item. */
const legacyFieldToFilter = (
    dimension: DimensionId,
    itemId: string | undefined
): DimensionRecord[] => (itemId ? [{ dimension, items: [{ id: itemId }] }] : [])

type CellValue = NonNullable<SavedVisualization['value']>

/* A legacy pivot table has a single stage, kept at the root, so its data
 * element value names no stage of its own. Without one, analytics aggregates
 * the data element across every stage it belongs to. */
const normalizeLegacyValue = (
    value: CellValue,
    vis: SavedVisualization,
    stageRef: LegacyDimensionContext['stageRef']
): CellValue =>
    stageRef && !value.programStage && vis.dataElementValueDimension
        ? { ...value, programStage: stageRef }
        : value

const normalizeCellValue = (
    vis: SavedVisualization,
    stageRef: LegacyDimensionContext['stageRef']
): void => {
    if (!vis.value) {
        delete vis.aggregationType
        return
    }
    vis.value = normalizeLegacyValue(vis.value, vis, stageRef)
    vis.aggregationType = replaceUnsupportedAggregationType(
        vis.aggregationType ?? 'DEFAULT',
        getCellValueItem(vis) ?? {}
    )
}

type TopLevelFilterFields = Pick<
    ApiSavedVisualization,
    'orgUnitField' | 'programStatus' | 'eventStatus'
>

const getTopLevelFilters = ({
    orgUnitField,
    programStatus,
    eventStatus,
}: TopLevelFilterFields): DimensionRecord[] => [
    ...legacyFieldToFilter('ou', orgUnitField),
    ...legacyFieldToFilter('programStatus', programStatus),
    ...legacyFieldToFilter('eventStatus', eventStatus),
]

/* Dropping a dimension rewrites the persisted shape, so it flips `legacy`
 * the same way the conversions do. */
const dropLegacyDimensions = (
    dims: DimensionRecord[],
    vis: SavedVisualization
): DimensionRecord[] => {
    const kept = dims.filter(
        (dim) => !DROPPED_LEGACY_DIMENSIONS.has(dim.dimension)
    )
    if (kept.length !== dims.length) {
        vis.legacy = true
    }
    return kept
}

/* Dropping a legend set can change what the Line Listing app shows for the
 * dimension, so it marks the vis legacy. */
const dropInvalidGroupingOfAxis = (
    dims: DimensionRecord[],
    vis: SavedVisualization
): DimensionRecord[] => {
    const kept = dropInvalidGrouping(dims)
    if (kept.some((dim, index) => dim !== dims[index])) {
        vis.legacy = true
    }
    return kept
}

const normalizeAxis = (
    dims: DimensionRecord[],
    context: LegacyDimensionContext,
    vis: SavedVisualization
): DimensionRecord[] =>
    dropInvalidGroupingOfAxis(
        dropLegacyDimensions(dims, vis).map((dim) =>
            normalizeLegacyDimension(dim, context, vis)
        ),
        vis
    )

const addTopLevelProgramDimension = (
    vis: SavedVisualization,
    program: ApiSavedVisualization['program']
): void => {
    if (!program || vis.programDimensions?.some((p) => p.id === program.id)) {
        return
    }
    vis.programDimensions = [...(vis.programDimensions ?? []), program]
}

/* A `timeField` holding a known backend enum value has been materialised into
 * a concrete time dimension; keep it only when it holds a data element or
 * attribute UID, which the analytics request still needs. Dropping a
 * known-enum `timeField` is an upgrade. */
const normalizeTimeField = (
    vis: SavedVisualization,
    timeField: string | undefined
): void => {
    if (typeof timeField !== 'string') {
        return
    }
    if (KNOWN_TIME_FIELD_VALUES.has(timeField)) {
        vis.legacy = true
    } else {
        vis.timeField = timeField
    }
}

type DefaultableFields = Pick<
    ApiSavedVisualization,
    'legend' | 'sortOrder' | 'topLimit'
>

const keepNonDefaultFields = (
    vis: SavedVisualization,
    { legend, sortOrder, topLimit }: DefaultableFields
): void => {
    if (isPopulatedLegendOption(legend)) {
        vis.legend = legend
    }
    if (sortOrder !== 0) {
        vis.sortOrder = sortOrder
    }
    if (topLimit !== 0) {
        vis.topLimit = topLimit
    }
}

/* Legacy visualizations don't set the hide flags reliably, so they are
 * inferred from the text. The apps that produced them never generated a
 * title, so an empty title means "no title" rather than "auto generated". */
const inferLegacyHideFlags = (vis: SavedVisualization): void => {
    if (!vis.legacy) {
        return
    }
    vis.hideTitle = !isPopulatedString(vis.title)
    vis.hideSubtitle = !isPopulatedString(vis.subtitle)
}

/**
 * Legacy → canonical normalisation for saved visualizations received from the
 * eventVisualizations API. Converts the legacy shapes (old line-listing
 * `legacy: true`, old event-visualizer top-level program/programStage, and old
 * dimension IDs) into the canonical shape this app persists.
 *
 * Scope:
 * - Propagate top-level program/programStage onto individual dimensions
 * - Ensure `programDimensions` includes the top-level program
 * - Convert legacy `pe` dimension into the proper time dimension
 * - Rename old dimension IDs (`createdDate`/`completedDate`/`lastUpdatedOn`)
 *   to their canonical form
 * - Convert legacy `orgUnitField` into an `ou` filter
 * - Convert top-level `programStatus` into a `programStatus` filter dimension,
 *   and top-level `eventStatus` (Event Reports) into an `eventStatus` filter
 *   dimension on the top-level stage
 * - Drop `timeField` when it holds a known backend enum value (e.g.
 *   `EVENT_DATE`) — the corresponding "which column" information is now
 *   encoded in the concrete time dimension produced above, so leaving
 *   `timeField` would duplicate it. Preserve `timeField` when it holds a
 *   data-element / attribute UID, since that's still a live analytics
 *   parameter
 * - Drop top-level `program` and `programStage`, after moving the stage onto
 *   a data element cell value that names none
 * - Drop the legacy `dy`/`latitude`/`longitude` dimensions
 * - Strip the program prefix the Line Listing app puts on the period and
 *   status items of a tracked entity line list (`programId.LAST_12_MONTHS`)
 * - Mark output as `legacy: true` whenever any of the above upgraded the
 *   persisted shape, so the vis cannot be overwritten in place — only "Save
 *   as" is allowed. Overwriting would silently persist in the canonical
 *   format, breaking older apps that still read the legacy shape. A rewrite
 *   that saves back something the Line Listing app reads the same way, and
 *   that shows the same visualization, does not imply `legacy`.
 * - Drop a dimension's `legendSet` when it cannot apply, ie. the dimension is not
 *   numeric or is a program indicator, or it carries a filter that is not a
 *   legend `IN:` filter. A program indicator's legend `IN:` filter goes with
 *   its legend set, since it picks legends that no longer apply. Grouping
 *   makes analytics return legend IDs, so a raw-value filter beside it matches
 *   nothing; the filter wins because it is always an explicit user choice, while
 *   a legend set may be a seeded default. It implies `legacy`: the Line
 *   Listing app may show the dimension differently without the legend set.
 * - Keep the top-level `aggregationType` and the cell `value` together: it
 *   says how the value is aggregated, so it is dropped when there is no value,
 *   and a missing one becomes `DEFAULT`, which analytics treats the same way:
 *   the value item's own type. The backend accepts either field without the
 *   other, though no known client saves that. A type analytics does not
 *   support for a cell value, and `DEFAULT` on an item whose own type is
 *   unsupported (such as NONE), become the fallback type; ER let users save
 *   both. Neither implies `legacy`: the Line Listing app has no pivot tables,
 *   and the visualization shows the same values.
 * - Rename an `ou` with a program and no stage, the enrollment org unit, to
 *   `enrollmentOu`. It implies `legacy`: the Line Listing app saves the
 *   enrollment org unit as `ou` and does not know `enrollmentOu`.
 * - Turn the sort into the header name analytics sorts by, and drop it when it
 *   names no line list column. Any change to the sort implies `legacy`:
 *   saving it in place can break or lose the sort in the Line Listing app,
 *   which does not read `stageId.ounamehierarchy`, for example.
 * - Drop a `legend` that has no strategy or style. Older apps save
 *   `{ showKey: false }` when no legend is used. It does not imply `legacy`:
 *   it is the same visualization without a legend.
 *
 * Out of scope (handled downstream — these run on every load, not just legacy
 * visualizations, so they do not imply the `legacy` flag):
 * - `completedOnly` → `eventStatus=COMPLETED` filter (not legacy-only)
 * - `PROGRAM_DATA_ELEMENT` → `DATA_ELEMENT` (wire → app shape)
 */
export const normalizeApiSavedVisualization = (
    apiVis: ApiSavedVisualization
): SavedVisualization => {
    const {
        program,
        programStage,
        orgUnitField,
        timeField,
        legacy,
        programStatus,
        eventStatus,
        columns = [],
        rows = [],
        filters = [],
        sortOrder,
        topLimit,
        legend,
        ...rest
    } = apiVis
    const normalizedVis = rest as SavedVisualization
    const context: LegacyDimensionContext = {
        outputType: rest.outputType as OutputType | undefined,
        timeField,
        programRef: program ? { id: program.id } : undefined,
        stageRef: programStage ? { id: programStage.id } : undefined,
    }

    // Legacy when a top-level signal is present, or a step below upgrades the
    // shape. A legacy vis can't be saved in place — that would rewrite it in
    // the canonical format and break older apps that read the original.
    if (
        legacy ||
        program ||
        programStage ||
        orgUnitField ||
        programStatus ||
        eventStatus
    ) {
        normalizedVis.legacy = true
    }

    normalizedVis.columns = normalizeAxis(columns, context, normalizedVis)
    normalizedVis.rows = normalizeAxis(rows, context, normalizedVis)
    normalizedVis.filters = normalizeAxis(
        [
            ...filters,
            ...getTopLevelFilters({
                orgUnitField,
                programStatus,
                eventStatus,
            }),
        ],
        context,
        normalizedVis
    )

    addTopLevelProgramDimension(normalizedVis, program)
    normalizeTimeField(normalizedVis, timeField)
    normalizeSavedSorting(normalizedVis)
    keepNonDefaultFields(normalizedVis, { legend, sortOrder, topLimit })
    normalizeCellValue(normalizedVis, context.stageRef)
    inferLegacyHideFlags(normalizedVis)

    return normalizedVis
}

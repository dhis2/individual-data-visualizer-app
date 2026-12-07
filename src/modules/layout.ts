import i18n from '@dhis2/d2-i18n'
import { isDimensionUnsupportedByVisType } from '@modules/dimension/blocking'
import { getEmptyPeriodAndOrgUnitDimensionIds } from '@modules/dimension/empty-dimensions'
import { toEventVisualizationDimensionId } from '@modules/dimension/translation'
import { parseUiRepetitions } from '@modules/repetitions'
import {
    selectLayoutAllDimensionIds,
    type VisUiConfigState,
} from '@store/vis-ui-config-slice'
import type {
    Axis,
    CurrentVisualization,
    DimensionArray,
    DimensionMetadataItem,
    DimensionRecord,
    Layout,
    MetadataStore,
    Program,
    VisualizationType,
} from '@types'

export const getAxisName = (axisId: Axis): string => getAxisNames()[axisId]

export const getAxisNames = (): Record<Axis, string> => ({
    columns: i18n.t('Columns'),
    filters: i18n.t('Filter'),
    rows: i18n.t('Rows'),
})

export const isDimensionInLayout = (
    layout: Layout,
    dimensionId: string
): boolean =>
    Object.values(layout).some((axisDimensionIds) =>
        axisDimensionIds.includes(dimensionId)
    )

/* The registration org unit belongs to no program, but an EVENT or ENROLLMENT
 * visualization stores it qualified with the one program it shows. */
const getLayoutProgramId = (
    visUiConfig: VisUiConfigState,
    metadataStore: MetadataStore
): string | undefined =>
    resolveLayoutContext(
        selectLayoutAllDimensionIds(visUiConfig),
        metadataStore
    ).programIds[0]

export const buildAxis = (
    dimensionIds: string[],
    visUiConfig: VisUiConfigState,
    metadataStore: MetadataStore
): DimensionArray =>
    dimensionIds.map((id) => {
        const dim = metadataStore.getDimensionMetadataItemOrThrow(id)
        const itemIds = visUiConfig.itemsByDimension[id]
        const conditions = visUiConfig.conditionsByDimension[id]
        const repetitions = visUiConfig.repetitionsByDimension[id]
        const dimensionId = toEventVisualizationDimensionId({
            dimensionId: dim.dimensionId ?? id,
            programId: dim.programId,
            outputType: visUiConfig.outputType,
        })
        const programId =
            dimensionId === 'registrationOu'
                ? getLayoutProgramId(visUiConfig, metadataStore)
                : dim.programId
        const dimensionRecord: DimensionRecord = {
            dimension: dimensionId,
        }
        if (itemIds?.length) {
            dimensionRecord.items = itemIds.map((itemId) => ({ id: itemId }))
        }
        if (conditions?.condition) {
            dimensionRecord.filter = conditions.condition
        }
        if (conditions?.legendSet) {
            dimensionRecord.legendSet = { id: conditions.legendSet }
        }
        if (repetitions) {
            dimensionRecord.repetition = {
                indexes: parseUiRepetitions(repetitions),
            }
        }
        if (programId) {
            dimensionRecord.program = { id: programId }
        }
        if (dim.programStageId) {
            dimensionRecord.programStage = { id: dim.programStageId }
        }
        if (dim.dimensionType) {
            dimensionRecord.dimensionType = dim.dimensionType
        }
        if (dim.optionSetId) {
            dimensionRecord.optionSet = { id: dim.optionSetId }
        }
        if (dim.valueType) {
            dimensionRecord.valueType = dim.valueType
        }
        return dimensionRecord
    })

const getLayoutDimensionMetadataItems = (
    dimensionIds: string[],
    metadataStore: MetadataStore
): DimensionMetadataItem[] =>
    dimensionIds.map((id) => metadataStore.getDimensionMetadataItemOrThrow(id))

export const collectProgramDimensions = (
    visUiConfig: VisUiConfigState,
    metadataStore: MetadataStore
): Program[] => {
    const layoutDims = getLayoutDimensionMetadataItems(
        selectLayoutAllDimensionIds(visUiConfig),
        metadataStore
    )
    const programsById = new Map<string, Program>()
    for (const dim of layoutDims) {
        const { programId } = dim
        if (!programId || programsById.has(programId)) {
            continue
        }
        programsById.set(
            programId,
            metadataStore.getProgramMetadataItemOrThrow(programId)
        )
    }
    return Array.from(programsById.values())
}

type TeiFields = {
    trackedEntityType: CurrentVisualization['trackedEntityType']
    attributeDimensions: CurrentVisualization['attributeDimensions']
}

/* A dimension's TET: TET-registration dims carry trackedEntityTypeId
 * directly; any dim with a programId resolves through the program's
 * trackedEntityType. Generic dims (period, org unit, metadata) have neither
 * and resolve to null. So do event programs, even with a trackedEntityType
 * set: a legacy misconfiguration that DHIS2's integrity checks report. */
export const resolveDimensionTetId = (
    dim: DimensionMetadataItem,
    metadataStore: MetadataStore
): string | null => {
    if (dim.trackedEntityTypeId) {
        return dim.trackedEntityTypeId
    }
    if (dim.programId) {
        const program = metadataStore.getProgramMetadataItemOrThrow(
            dim.programId
        )
        return program.programType === 'WITH_REGISTRATION'
            ? (program.trackedEntityType?.id ?? null)
            : null
    }
    return null
}

export type LayoutContext = {
    programIds: string[]
    programStageIds: string[]
    tetId: string | null
}

/* The programs, program stages and tracked entity type the layout's dimensions
 * reference. tetId is the first one found in iteration order; layouts that mix
 * multiple TETs are an invalid state surfaced elsewhere (the action buttons
 * count TETs separately). Throws if a dimension id has no metadata in the
 * store, so callers must pass ids known to be present. */
export const resolveLayoutContext = (
    dimensionIds: string[],
    metadataStore: MetadataStore
): LayoutContext => {
    const programIds = new Set<string>()
    const programStageIds = new Set<string>()
    let tetId: string | null = null

    for (const dim of getLayoutDimensionMetadataItems(
        dimensionIds,
        metadataStore
    )) {
        if (dim.programId) {
            programIds.add(dim.programId)
        }
        if (dim.programStageId) {
            programStageIds.add(dim.programStageId)
        }
        if (!tetId) {
            tetId = resolveDimensionTetId(dim, metadataStore)
        }
    }

    return {
        programIds: Array.from(programIds),
        programStageIds: Array.from(programStageIds),
        tetId,
    }
}

/* The same context for the cell value, which sits outside the layout. Unlike
 * a layout id, it is read without throwing: the cell value can outlive its
 * metadata for a moment — a load prunes the store before the new config
 * lands — and this runs on every bottom bar render. */
export const resolveCellValueContext = (
    cellValueId: string | undefined,
    metadataStore: MetadataStore
): LayoutContext =>
    cellValueId && metadataStore.getDimensionMetadataItem(cellValueId)
        ? resolveLayoutContext([cellValueId], metadataStore)
        : { programIds: [], programStageIds: [], tetId: null }

type LayoutConversionResult = {
    convertedLayout: Layout
    invalidDimensionIds: string[]
    emptyDimensionIds: string[]
}

export const convertLayoutForVisType = ({
    layout,
    itemsByDimension,
    targetVisType,
    getDimension,
}: {
    layout: Layout
    itemsByDimension: Record<string, string[] | undefined>
    targetVisType: VisualizationType
    getDimension: (id: string) => DimensionMetadataItem
}): LayoutConversionResult => {
    /* A line list has no rows axis and accepts every dimension a pivot table
     * can hold, so the rows merge into the columns and nothing is dropped. */
    if (targetVisType === 'LINE_LIST') {
        return {
            convertedLayout: {
                columns: [...layout.columns, ...layout.rows],
                rows: [],
                filters: [...layout.filters],
            },
            invalidDimensionIds: [],
            emptyDimensionIds: [],
        }
    }

    const convertedLayout: Layout = { columns: [], rows: [], filters: [] }
    const invalidDimensionIds: string[] = []

    for (const id of layout.filters) {
        const dimension = getDimension(id)
        if (isDimensionUnsupportedByVisType(dimension, targetVisType)) {
            invalidDimensionIds.push(id)
        } else {
            convertedLayout.filters.push(id)
        }
    }

    for (const id of layout.columns) {
        const dimension = getDimension(id)
        if (isDimensionUnsupportedByVisType(dimension, targetVisType)) {
            invalidDimensionIds.push(id)
        } else {
            switch (dimension.dimensionType) {
                case 'ORGANISATION_UNIT':
                    convertedLayout.columns.push(id)
                    break
                case 'PERIOD':
                    convertedLayout.rows.push(id)
                    break
                default:
                    convertedLayout.filters.push(id)
            }
        }
    }

    /* A line list has no rows in the layout, so there is no need to iterate
     * layout.rows. */
    return {
        convertedLayout,
        invalidDimensionIds,
        emptyDimensionIds: getEmptyPeriodAndOrgUnitDimensionIds({
            layout: convertedLayout,
            itemsByDimension,
            getDimension,
        }),
    }
}

export const resolveTeiFields = (
    visUiConfig: VisUiConfigState,
    metadataStore: MetadataStore
): TeiFields => {
    const dimensionIds = selectLayoutAllDimensionIds(visUiConfig)
    const layoutDims = getLayoutDimensionMetadataItems(
        dimensionIds,
        metadataStore
    )
    const { outputType } = visUiConfig

    const teaDims = layoutDims.filter(
        (dim) => dim.dimensionType === 'PROGRAM_ATTRIBUTE'
    )
    const attributeDimensions =
        teaDims.length > 0
            ? teaDims.map((dim) => ({
                  attribute: { id: dim.dimensionId, name: dim.name },
              }))
            : undefined

    /* The backend reads a tracked entity type as marking a multi-program
     * visualization, whatever the output type. */
    if (outputType !== 'TRACKED_ENTITY_INSTANCE') {
        return { trackedEntityType: undefined, attributeDimensions }
    }

    const { tetId } = resolveLayoutContext(dimensionIds, metadataStore)

    if (!tetId) {
        throw new Error(
            'Cannot resolve trackedEntityType for outputType=TRACKED_ENTITY_INSTANCE: the layout has no dimension carrying TET context'
        )
    }

    const tet = metadataStore.getMetadataItemOrThrow(tetId)
    return {
        trackedEntityType: { id: tet.id, name: tet.name },
        attributeDimensions,
    }
}

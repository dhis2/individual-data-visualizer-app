import type {
    EventVisualization as EventVisualizationGenerated,
    ValueType,
    LegendDisplayStrategy,
    LegendDisplayStyle,
    DimensionalItemObject,
} from './dhis2-openapi-schemas'
import type { DimensionType } from './dimension'
import type { MetadataInputMap } from './metadata'
import type { EventVisualizationOptions } from './options'
import type { Program, TrackedEntityTypeRef } from './program'
import type { ProgramStage } from './program-stage'
import type { VisualizationType } from './visualization-type'

type IdRecord = { id: string }
type IdNameRecord = IdRecord & { name: string }

type MetadataRecordArray<T extends string> = Array<Record<T, IdNameRecord>>

type DimensionWithItemsArray<
    TDimension extends string,
    TItems extends string,
> = Array<
    Record<TDimension, IdNameRecord> & Partial<Record<TItems, IdNameRecord[]>>
>

/**
 * DimensionRecord represents dimension data from the DHIS2 API.
 *
 * dimensionType can be:
 * - 'PROGRAM_DATA_ELEMENT' (untransformed API value)
 * - A DimensionType value (includes transformed values like 'DATA_ELEMENT',
 *   plus app-specific types like 'STATUS' and 'USER')
 *
 * transformDimensions() converts PROGRAM_DATA_ELEMENT → DATA_ELEMENT where needed.
 */
/* repetition: only `indexes` is meaningful on write — the backend's
 * populateEventRepetitions() hydrates `dimension` and `parent` from the
 * owning DimensionalObject and axis. The OpenAPI EventRepetition type
 * marks those fields required, but in practice the frontend only sends
 * indexes and the backend fills in the rest. */
export type DimensionRecord = {
    dimension: string
    dimensionType?: DimensionType | 'PROGRAM_DATA_ELEMENT'
    filter?: string
    program?: IdRecord
    programStage?: IdRecord
    /* The API returns the name of an option set and a legend set alongside its
     * id (see dimensionFields); the app only ever writes the id. */
    optionSet?: IdRecord & { name?: string }
    valueType?: ValueType
    legendSet?: IdRecord & { name?: string }
    repetition?: {
        indexes: number[]
        dimension?: string
        parent?: 'COLUMN' | 'ROW' | 'FILTER'
        program?: string
        programStage?: string
    }
    items?: Array<DimensionalItemObject>
}

export type DimensionArray = Array<DimensionRecord>

type ProgramDimensionArray = Array<Program>

/* A data element or attribute as `getAggregatableDimensionFields` fetches it.
 * `aggregationType` is the item's own default, not the one the visualization
 * applies to the cell value. */
export type AggregatableDimension = IdRecord & {
    name?: string
    valueType?: ValueType
    aggregationType?: EventVisualizationGenerated['aggregationType']
}

type DataElementDimensionArray = Array<{
    legendSet: IdNameRecord
    dataElement: IdNameRecord & AggregatableDimension
}>

type SavedVisualizationFieldOverrides = {
    id: string
    // API transforms with ~rename or custom structures
    columns: DimensionArray
    rows: DimensionArray
    filters: DimensionArray
    program: Program
    programStage: ProgramStage
    programDimensions?: ProgramDimensionArray
    trackedEntityType?: TrackedEntityTypeRef
    /* How the cell `value` is aggregated. Not the same as the value item's
     * own default, which is on `dataElementValueDimension` or
     * `attributeValueDimension`. The backend does not require it, and leaves
     * it out when it is not set. */
    aggregationType?: EventVisualizationGenerated['aggregationType']

    // Custom dimension metadata arrays (from getDimensionMetadataFields)
    dataElementDimensions: DataElementDimensionArray
    attributeDimensions?: Array<{
        attribute: IdNameRecord & AggregatableDimension
    }>
    programIndicatorDimensions: MetadataRecordArray<'programIndicator'>
    categoryDimensions: DimensionWithItemsArray<'category', 'categoryOptions'>
    categoryOptionGroupSetDimensions: DimensionWithItemsArray<
        'categoryOptionGroupSet',
        'categoryOptionGroups'
    >
    organisationUnitGroupSetDimensions: DimensionWithItemsArray<
        'organisationUnitGroupSet',
        'organisationUnitGroups'
    >
    dataElementGroupSetDimensions: MetadataRecordArray<'dataElementGroupSet'>

    // Manual overrides for better typing
    legend: {
        set: { id: string; displayName: string }
        strategy: LegendDisplayStrategy
        style: LegendDisplayStyle
        showKey: boolean
    }
    metaData: MetadataInputMap
    type: VisualizationType
    /* The item chosen as the cell value and the stage it was chosen from.
     * Its details are in the data element or attribute field below, whichever
     * the backend resolved the id to. */
    value?: IdRecord & { programStage?: IdRecord }
    dataElementValueDimension?: AggregatableDimension
    attributeValueDimension?: AggregatableDimension
}

/**
 * ApiSavedVisualization is the pre-normalization shape as received from the
 * eventVisualizations API. It still carries the legacy top-level `program` and
 * `programStage` fields and may represent either of the two legacy shapes
 * (`legacy: true` from the old line-listing app, or the old event-visualizer
 * shape with top-level program/programStage). This is the input to the
 * legacy → canonical normaliser.
 */
export type ApiSavedVisualization = Omit<
    EventVisualizationGenerated,
    // Omit overridden fields so optional fields from the generated type can be set to required
    | keyof SavedVisualizationFieldOverrides
    | 'interpretations'
    | 'userGroupAccesses'
    | 'publicAccess'
    | 'rewindRelativePeriods'
    | 'userOrganisationUnit'
    | 'userOrganisationUnitChildren'
    | 'userOrganisationUnitGrandChildren'
    | 'externalAccess'
    | 'relativePeriods'
    | 'columnDimensions'
    | 'rowDimensions'
    | 'filterDimensions'
    | 'organisationUnitGroups'
    | 'itemOrganisationUnitGroups'
    | 'indicators'
    | 'dataElements'
    | 'dataElementOperands'
    | 'dataElementGroups'
    | 'dataSets'
    | 'periods'
    | 'organisationUnitLevels'
    | 'organisationUnits'
    | 'user'
> &
    SavedVisualizationFieldOverrides

/**
 * SavedVisualization is the canonical, normalised shape the app works with.
 * `program` and `programStage` are not carried at the top level — programs
 * live in `programDimensions`, stages on individual dimension entries.
 * `legacy` remains (optional) so the app can disable regular save on legacy
 * visualizations and only allow "Save as".
 */
export type SavedVisualization = Omit<
    ApiSavedVisualization,
    'program' | 'programStage'
>

export type EmptyVisualization = Record<string, never>
/* All the app keeps of the cell value: the item and the stage it was chosen
 * from. Anything else about the item is read from the metadata store. */
export type CellValueRef = NonNullable<SavedVisualization['value']>

export type CurrentVisualization = Pick<
    SavedVisualization,
    | 'type'
    | 'outputType'
    | 'columns'
    | 'rows'
    | 'filters'
    | 'trackedEntityType'
    | 'attributeDimensions'
    | 'programDimensions'
    | 'sorting'
    | 'aggregationType'
> &
    EventVisualizationOptions & {
        id?: string
        value?: CellValueRef
    }

export type DisplayedVisualization = CurrentVisualization &
    Partial<Pick<SavedVisualization, 'displayTitle' | 'displaySubtitle'>>

export type VisualizationDisplayTexts = Pick<
    SavedVisualization,
    'displayName' | 'displayDescription' | 'displayTitle' | 'displaySubtitle'
>

export type VisualizationNameDescription = Pick<
    SavedVisualization,
    'name' | 'displayName' | 'description' | 'displayDescription'
>

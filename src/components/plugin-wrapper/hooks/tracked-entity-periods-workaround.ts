import { extractPlainDimensionId } from '@modules/dimension/ids'
import type { Axis, DimensionArray, DimensionRecord, OutputType } from '@types'

type AdaptedVisualization = Record<Axis, DimensionArray> & {
    outputType: OutputType
}

const TIME_DIMENSION_WIRE_NAMES: ReadonlySet<string> = new Set([
    'EVENT_DATE',
    'SCHEDULED_DATE',
    'ENROLLMENT_DATE',
    'INCIDENT_DATE',
    'LAST_UPDATED',
    'CREATED',
])

const hasSeveralPeriods = ({
    dimension,
    items = [],
}: DimensionRecord): boolean =>
    items.length > 1 &&
    TIME_DIMENSION_WIRE_NAMES.has(extractPlainDimensionId(dimension))

/* The period goes into the dimension name: the analytics library merges the
 * items of dimensions that share a name. */
const toOneDimensionPerPeriod = (dimensions: DimensionArray): DimensionArray =>
    dimensions.flatMap((dim) =>
        hasSeveralPeriods(dim)
            ? (dim.items ?? []).map((item) => ({
                  ...dim,
                  dimension: `${dim.dimension}:${item.id}`,
                  items: [],
              }))
            : [dim]
    )

/* The tracked entities query endpoint applies only the first period of a time
 * dimension (DHIS2-22699), so each period is sent as a dimension of its own,
 * until the backend is fixed. */
export const splitTrackedEntityPeriods = <T extends AdaptedVisualization>(
    adaptedVisualization: T
): T =>
    adaptedVisualization.outputType === 'TRACKED_ENTITY_INSTANCE'
        ? {
              ...adaptedVisualization,
              columns: toOneDimensionPerPeriod(adaptedVisualization.columns),
              rows: toOneDimensionPerPeriod(adaptedVisualization.rows),
              filters: toOneDimensionPerPeriod(adaptedVisualization.filters),
          }
        : adaptedVisualization

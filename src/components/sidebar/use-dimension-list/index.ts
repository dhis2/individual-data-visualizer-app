// Main hook - primary export
export { useDimensionList } from './use-dimension-list'
export type { UseDimensionListOptions } from './use-dimension-list'
export { useDimensionListResult } from './use-dimension-list-result'
export type {
    FetchedDimensions,
    UseDimensionListResult,
} from './use-dimension-list-result'
export { usePagedDimensions } from './use-paged-dimensions'

// Helper function used externally (card-event.tsx)
export { computeIsDisabledByFilter } from './filter-helpers'

// Internal exports for testing only - not part of public API
// Tests import from '..' so they need these exports
export { buildQuery } from './query-helpers'
export { filterDimensions, isFetchEnabledByFilter } from './filter-helpers'

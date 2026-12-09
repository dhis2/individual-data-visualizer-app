// Main hook - primary export
export { useDimensionList } from './use-dimension-list'
export type {
    UseDimensionListOptions,
    UseDimensionListResult,
} from './use-dimension-list'

// Helper function used externally (card-event.tsx)
export { computeIsDisabledByFilter } from './filter-helpers'

// Internal exports for testing only - not part of public API
// Tests import from '..' so they need these exports
export { buildQuery } from './query-helpers'
export { filterDimensions, isFetchEnabledByFilter } from './filter-helpers'

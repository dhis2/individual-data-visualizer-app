import type {
    DataSourceFilter,
    DimensionMetadataItem,
    DimensionType,
    SingleQuery,
} from '@types'
import { getDimensionTypesFromBaseQuery } from './query-helpers'

export const isFetchEnabledByFilter = (
    baseQuery: SingleQuery,
    filter: DataSourceFilter | null
): boolean => {
    if (!filter) {
        return true
    }
    const dimensionTypes = getDimensionTypesFromBaseQuery(baseQuery)
    return dimensionTypes === null || dimensionTypes.includes(filter)
}

export const filterDimensions = (
    dimensions: DimensionMetadataItem[],
    searchTerm: string,
    filter: DataSourceFilter | null
): DimensionMetadataItem[] => {
    const lowerSearchTerm = searchTerm.toLocaleLowerCase()

    return dimensions.filter((dimension) => {
        const searchTermMatch =
            !lowerSearchTerm ||
            dimension.name.toLocaleLowerCase().includes(lowerSearchTerm)
        const filterMatch = !filter || dimension.dimensionType === filter
        return searchTermMatch && filterMatch
    })
}

export const computeIsDisabledByFilter = (
    baseQuery: SingleQuery | undefined,
    filter: DataSourceFilter | null,
    fixedDimensionTypes: readonly DimensionType[] = []
): boolean => {
    const hasMatchingFixedDimensionType =
        filter !== null &&
        Array.isArray(fixedDimensionTypes) &&
        fixedDimensionTypes.includes(filter)

    if (baseQuery) {
        // List with query: disabled if fetch not enabled AND no matching fixed dimension
        const isFetchEnabled = isFetchEnabledByFilter(baseQuery, filter)
        return !isFetchEnabled && !hasMatchingFixedDimensionType
    }
    // Fixed-only list: disabled only if filter doesn't match any fixed dimension
    return filter !== null && !hasMatchingFixedDimensionType
}

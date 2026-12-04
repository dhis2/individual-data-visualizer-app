import type {
    DataSourceFilter,
    DimensionMetadataItem,
    DimensionType,
} from '@types'

/* Without dimension types the list's types are unknown, so it fetches
 * whatever the filter. */
export const isFetchEnabledByFilter = (
    dimensionTypes: readonly DimensionType[] | undefined,
    filter: DataSourceFilter | null
): boolean => !filter || !dimensionTypes || dimensionTypes.includes(filter)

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

type ComputeIsDisabledByFilterConfig = {
    filter: DataSourceFilter | null
    hasBaseQuery: boolean
    dimensionTypes?: readonly DimensionType[]
    fixedDimensionTypes?: readonly DimensionType[]
}

export const computeIsDisabledByFilter = ({
    filter,
    hasBaseQuery,
    dimensionTypes,
    fixedDimensionTypes = [],
}: ComputeIsDisabledByFilterConfig): boolean => {
    if (filter === null || fixedDimensionTypes.includes(filter)) {
        return false
    }
    return !hasBaseQuery || !isFetchEnabledByFilter(dimensionTypes, filter)
}

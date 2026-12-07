import type {
    DataSourceFilter,
    DimensionMetadataItem,
    DimensionType,
} from '@types'

export const isFetchEnabledByFilter = (
    dimensionTypes: readonly DimensionType[] | undefined,
    filter: DataSourceFilter | null
): boolean => !filter || Boolean(dimensionTypes?.includes(filter))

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
    filter: DataSourceFilter | null,
    dimensionTypes: readonly DimensionType[]
): boolean => filter !== null && !dimensionTypes.includes(filter)

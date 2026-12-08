import type { EngineError } from '@api/parse-engine-error'
import { useAppSelector } from '@hooks'
import { getFilter, getSearchTerm } from '@store/dimensions-selection-slice'
import type {
    DimensionListKey,
    DimensionMetadataItem,
    DimensionType,
} from '@types'
import { useMemo } from 'react'
import { defaultTransformer, type Transformer } from './default-transformer'
import { computeIsDisabledByFilter, filterDimensions } from './filter-helpers'
import type { DimensionListBaseQuery } from './query-helpers'
import { useFetchedDimensions } from './use-fetched-dimensions'

export type UseDimensionListOptions = {
    dimensionListKey?: DimensionListKey
    fixedDimensions?: DimensionMetadataItem[]
    baseQuery?: DimensionListBaseQuery
    dimensionTypes?: readonly DimensionType[]
    transformer?: Transformer
}

export type UseDimensionListResult = {
    dimensions: DimensionMetadataItem[]
    isLoading: boolean
    isFetchingMore: boolean
    error?: EngineError
    hasMore: boolean
    hasNoData: boolean
    loadMore: () => void
    isDisabledByFilter: boolean
    resolvedSearchTerm: string
}

const DEFAULT_FIXED_DIMENSIONS: DimensionMetadataItem[] = []

export const useDimensionList = ({
    dimensionListKey,
    fixedDimensions = DEFAULT_FIXED_DIMENSIONS,
    baseQuery,
    dimensionTypes,
    transformer = defaultTransformer,
}: UseDimensionListOptions): UseDimensionListResult => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const {
        fetchedDimensions,
        isLoading,
        isFetchingMore,
        error,
        hasMore,
        hasNoData,
        loadMore,
        resolvedSearchTerm,
    } = useFetchedDimensions({
        dimensionListKey,
        baseQuery,
        dimensionTypes,
        transformer,
        searchTerm,
        filter,
    })
    // Combine and filter dimensions
    const dimensions = useMemo(() => {
        const filteredInitial = filterDimensions(
            fixedDimensions,
            resolvedSearchTerm,
            filter
        )
        // Fetched dimensions are filtered server-side but need client-side filter
        const filteredFetched = filterDimensions(fetchedDimensions, '', filter)
        return [...filteredInitial, ...filteredFetched]
    }, [fixedDimensions, fetchedDimensions, resolvedSearchTerm, filter])
    const isDisabledByFilter = useMemo(() => {
        const fixedDimensionTypes = fixedDimensions.map((d) => d.dimensionType)
        return computeIsDisabledByFilter(filter, [
            ...(dimensionTypes ?? []),
            ...fixedDimensionTypes,
        ])
    }, [dimensionTypes, filter, fixedDimensions])

    return useMemo(
        () => ({
            dimensions,
            isLoading,
            isFetchingMore,
            error,
            hasMore,
            hasNoData: fixedDimensions.length === 0 && hasNoData,
            loadMore,
            isDisabledByFilter,
            resolvedSearchTerm,
        }),
        [
            dimensions,
            isLoading,
            isFetchingMore,
            error,
            hasMore,
            fixedDimensions.length,
            hasNoData,
            loadMore,
            isDisabledByFilter,
            resolvedSearchTerm,
        ]
    )
}

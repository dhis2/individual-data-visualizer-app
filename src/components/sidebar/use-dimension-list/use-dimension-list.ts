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
import {
    isFetchedOnceQuery,
    type DimensionListBaseQuery,
} from './query-helpers'
import { useClientSideDimensions } from './use-client-side-dimensions'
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
const NO_DIMENSIONS: DimensionMetadataItem[] = []

export const useDimensionList = ({
    dimensionListKey,
    fixedDimensions = DEFAULT_FIXED_DIMENSIONS,
    baseQuery,
    dimensionTypes,
    transformer = defaultTransformer,
}: UseDimensionListOptions): UseDimensionListResult => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const isFetchedOnce = isFetchedOnceQuery(baseQuery)
    const {
        fetchedDimensions,
        isLoading,
        isFetchingMore,
        error,
        hasMore: hasMoreFetched,
        hasNoData,
        loadMore: loadMoreFetched,
        resolvedSearchTerm,
    } = useFetchedDimensions({
        dimensionListKey,
        baseQuery,
        dimensionTypes,
        transformer,
        searchTerm,
        filter,
    })
    const clientSide = useClientSideDimensions(
        isFetchedOnce ? fetchedDimensions : NO_DIMENSIONS,
        resolvedSearchTerm,
        filter
    )
    const dimensions = useMemo(() => {
        const filteredFixed = filterDimensions(
            fixedDimensions,
            resolvedSearchTerm,
            filter
        )
        /* The server searches a paged list, but a page can still hold types
         * the filter leaves out. */
        const shownFetched = isFetchedOnce
            ? clientSide.dimensions
            : filterDimensions(fetchedDimensions, '', filter)
        return [...filteredFixed, ...shownFetched]
    }, [
        fixedDimensions,
        fetchedDimensions,
        resolvedSearchTerm,
        filter,
        isFetchedOnce,
        clientSide.dimensions,
    ])
    const hasMore = isFetchedOnce ? clientSide.hasMore : hasMoreFetched
    const loadMore = isFetchedOnce ? clientSide.loadMore : loadMoreFetched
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

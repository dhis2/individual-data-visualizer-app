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
import { useClientSideShownCount } from './use-client-side-shown-count'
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
        resolvedFilter,
    } = useFetchedDimensions({
        dimensionListKey,
        baseQuery,
        dimensionTypes,
        transformer,
        searchTerm,
        filter,
    })
    const { shownCount, loadMore: loadMoreShown } = useClientSideShownCount(
        resolvedSearchTerm,
        resolvedFilter
    )
    const matchingFetchedOnce = useMemo(
        () =>
            isFetchedOnce
                ? filterDimensions(
                      fetchedDimensions,
                      resolvedSearchTerm,
                      resolvedFilter
                  )
                : NO_DIMENSIONS,
        [isFetchedOnce, fetchedDimensions, resolvedSearchTerm, resolvedFilter]
    )
    const dimensions = useMemo(() => {
        const filteredFixed = filterDimensions(
            fixedDimensions,
            resolvedSearchTerm,
            resolvedFilter
        )
        const shownFetched = isFetchedOnce
            ? matchingFetchedOnce.slice(0, shownCount)
            : fetchedDimensions
        return [...filteredFixed, ...shownFetched]
    }, [
        fixedDimensions,
        fetchedDimensions,
        resolvedSearchTerm,
        resolvedFilter,
        isFetchedOnce,
        matchingFetchedOnce,
        shownCount,
    ])
    const hasMore = isFetchedOnce
        ? matchingFetchedOnce.length > shownCount
        : hasMoreFetched
    const loadMore = isFetchedOnce ? loadMoreShown : loadMoreFetched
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

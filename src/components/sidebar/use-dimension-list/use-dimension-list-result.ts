import type { EngineError } from '@api/parse-engine-error'
import { useAppSelector } from '@hooks'
import { getFilter, getSearchTerm } from '@store/dimensions-selection-slice'
import type {
    DataSourceFilter,
    DimensionMetadataItem,
    DimensionType,
} from '@types'
import { useMemo } from 'react'
import { computeIsDisabledByFilter, filterDimensions } from './filter-helpers'
import type { SearchResults } from './search-results'

export type FetchedDimensions = {
    /* Fetched items matching the shown search and filter, cut to the shown count */
    dimensions: DimensionMetadataItem[]
    isSettled: boolean
    resolvedSearchTerm: string
    resolvedFilter: DataSourceFilter | null
    isLoading: boolean
    isFetchingMore: boolean
    error?: EngineError
    hasMore: boolean
    loadMore: () => void
    /* The server's whole list, without search or filter, came back empty */
    isRemoteListEmpty: boolean
}

export type UseDimensionListResult = {
    dimensions: DimensionMetadataItem[]
    isLoading: boolean
    isFetchingMore: boolean
    error?: EngineError
    hasMore: boolean
    isEntireListEmpty: boolean
    loadMore: () => void
    isDisabledByFilter: boolean
    /* Whether the shown items are for the current search and filter */
    isSettled: boolean
    resolvedSearchTerm: string
    resolvedFilter: DataSourceFilter | null
    searchResults: SearchResults
}

type UseDimensionListResultOptions = {
    fixedDimensions?: DimensionMetadataItem[]
    dimensionTypes?: readonly DimensionType[]
    fetched?: FetchedDimensions
}

const NO_DIMENSIONS: DimensionMetadataItem[] = []
const loadNothingMore = () => {}

export const useDimensionListResult = ({
    fixedDimensions = NO_DIMENSIONS,
    dimensionTypes,
    fetched,
}: UseDimensionListResultOptions): UseDimensionListResult => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const isSettled = fetched ? fetched.isSettled : true
    const resolvedSearchTerm = fetched ? fetched.resolvedSearchTerm : searchTerm
    const resolvedFilter = fetched ? fetched.resolvedFilter : filter
    const fetchedDimensions = fetched ? fetched.dimensions : NO_DIMENSIONS

    const dimensions = useMemo(
        () => [
            ...filterDimensions(
                fixedDimensions,
                resolvedSearchTerm,
                resolvedFilter
            ),
            ...fetchedDimensions,
        ],
        [fixedDimensions, resolvedSearchTerm, resolvedFilter, fetchedDimensions]
    )
    const getSearchResults = (): SearchResults => {
        if (!isSettled) {
            return 'pending'
        }
        return dimensions.length > 0 ? 'found' : 'notFound'
    }
    const searchResults = getSearchResults()
    const isEntireListEmpty =
        fixedDimensions.length === 0 &&
        (fetched ? fetched.isRemoteListEmpty : false)
    const isDisabledByFilter = useMemo(
        () =>
            computeIsDisabledByFilter(filter, [
                ...(dimensionTypes ?? []),
                ...fixedDimensions.map(({ dimensionType }) => dimensionType),
            ]),
        [dimensionTypes, filter, fixedDimensions]
    )

    const isLoading = fetched ? fetched.isLoading : false
    const isFetchingMore = fetched ? fetched.isFetchingMore : false
    const error = fetched?.error
    const hasMore = fetched ? fetched.hasMore : false
    const loadMore = fetched ? fetched.loadMore : loadNothingMore

    return useMemo(
        () => ({
            dimensions,
            isLoading,
            isFetchingMore,
            error,
            hasMore,
            isEntireListEmpty,
            loadMore,
            isDisabledByFilter,
            isSettled,
            resolvedSearchTerm,
            resolvedFilter,
            searchResults,
        }),
        [
            dimensions,
            isLoading,
            isFetchingMore,
            error,
            hasMore,
            isEntireListEmpty,
            loadMore,
            isDisabledByFilter,
            isSettled,
            resolvedSearchTerm,
            resolvedFilter,
            searchResults,
        ]
    )
}

import type { EngineError } from '@api/parse-engine-error'
import type { DimensionMetadataItem } from '@types'
import { useCallback, useReducer } from 'react'

export type ListFetchState = {
    isUninitialized: boolean
    isLoading: boolean
    isFetching: boolean
    isFetchingMore: boolean
    fetchedDimensions: DimensionMetadataItem[]
    nextPage: number | null
    error?: EngineError
    hasNoData: boolean
}
type FetchSuccessPayload = {
    dimensions: DimensionMetadataItem[]
    currentPage: number
    nextPage: number | null
    /* A search, or a filter that leaves out some of the list's types */
    isNarrowedRequest: boolean
}
type FetchStartAction = {
    type: 'FETCH_START'
    payload: {
        page: number
    }
}
type FetchSuccessAction = {
    type: 'FETCH_SUCCESS'
    payload: FetchSuccessPayload
}
type FetchErrorAction = {
    type: 'FETCH_ERROR'
    payload: EngineError
}

type DimensionListAction =
    FetchStartAction | FetchSuccessAction | FetchErrorAction

const initialDimensionListState: ListFetchState = {
    isUninitialized: true,
    isLoading: false,
    isFetching: false,
    isFetchingMore: false,
    fetchedDimensions: [],
    nextPage: null,
    error: undefined,
    hasNoData: false,
}

const reducer = (
    state: ListFetchState,
    action: DimensionListAction
): ListFetchState => {
    switch (action.type) {
        case 'FETCH_START':
            return {
                ...state,
                isUninitialized: false,
                isLoading: state.isUninitialized,
                isFetching: true,
                isFetchingMore: action.payload.page > 1,
                error: undefined,
            }

        case 'FETCH_SUCCESS': {
            const fetchedDimensions =
                action.payload.currentPage === 1
                    ? action.payload.dimensions
                    : [...state.fetchedDimensions, ...action.payload.dimensions]
            return {
                ...state,
                isUninitialized: false,
                isLoading: false,
                isFetchingMore: false,
                isFetching: false,
                fetchedDimensions,
                nextPage: action.payload.nextPage,
                error: undefined,
                hasNoData:
                    !action.payload.isNarrowedRequest &&
                    fetchedDimensions.length === 0,
            }
        }

        case 'FETCH_ERROR':
            return {
                ...state,
                isUninitialized: false,
                isLoading: false,
                isFetchingMore: false,
                isFetching: false,
                error: action.payload,
                hasNoData: false,
            }
        default:
            return state
    }
}

export const useListFetchState = (
    initialState: ListFetchState = initialDimensionListState
) => {
    const [fetchState, dispatch] = useReducer(reducer, initialState)
    const onFetchStart = useCallback(
        (page: number) => dispatch({ type: 'FETCH_START', payload: { page } }),
        []
    )

    const onFetchSuccess = useCallback(
        (payload: FetchSuccessPayload) =>
            dispatch({ type: 'FETCH_SUCCESS', payload }),
        []
    )

    const onFetchError = useCallback(
        (error: EngineError) =>
            dispatch({ type: 'FETCH_ERROR', payload: error }),
        []
    )

    return {
        fetchState,
        onFetchStart,
        onFetchSuccess,
        onFetchError,
    }
}

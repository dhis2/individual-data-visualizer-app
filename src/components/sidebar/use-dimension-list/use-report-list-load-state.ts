import type { EngineError } from '@api/parse-engine-error'
import { useAppDispatch } from '@hooks'
import {
    addDimensionListLoadingState,
    removeDimensionListLoadingState,
    setDimensionListLoadError,
    setDimensionListLoadStart,
    setDimensionListLoadSuccess,
} from '@store/dimensions-selection-slice'
import type { DimensionListKey } from '@types'
import { useEffect } from 'react'

export const useReportListLoadState = (
    listKey: DimensionListKey | undefined,
    { isFetching, error }: { isFetching: boolean; error?: EngineError }
): void => {
    const appDispatch = useAppDispatch()

    useEffect(() => {
        if (listKey) {
            appDispatch(addDimensionListLoadingState(listKey))
            return () => {
                appDispatch(removeDimensionListLoadingState(listKey))
            }
        }
    }, [appDispatch, listKey])
    useEffect(() => {
        if (!listKey) {
            return
        }
        if (isFetching) {
            appDispatch(setDimensionListLoadStart(listKey))
        } else if (error) {
            appDispatch(setDimensionListLoadError({ id: listKey, error }))
        } else {
            appDispatch(setDimensionListLoadSuccess(listKey))
        }
    }, [appDispatch, listKey, isFetching, error])
}

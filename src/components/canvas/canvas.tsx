import type { EngineError } from '@api/parse-engine-error'
import { useHasUnappliedChanges } from '@components/layout-panel/bottom-bar/use-has-unapplied-changes'
import { PluginWrapper } from '@components/plugin-wrapper/plugin-wrapper'
import { StartScreen } from '@components/start-screen/start-screen'
import { useAppDispatch, useAppSelector } from '@hooks'
import { isVisualizationEmpty } from '@modules/visualization/guards'
import { withDisplayTitles } from '@modules/visualization/title'
import { getCurrentVis } from '@store/current-vis-slice'
import {
    getIsVisualizationLoading,
    getVisualizationLoadError,
    setUnauthorizedError,
} from '@store/loader-slice'
import { getSavedVis } from '@store/saved-vis-slice'
import { tLoadSavedVisualization, tSetCurrentVisSorting } from '@store/thunks'
import { setUiActiveDimensionModal } from '@store/ui-slice'
import type { Sorting } from '@types'
import { useCallback, useMemo, type FC } from 'react'
import { UnappliedChangesOverlay } from './unapplied-changes-overlay'

export const Canvas: FC = () => {
    const dispatch = useAppDispatch()
    const currentVis = useAppSelector(getCurrentVis)
    const savedVis = useAppSelector(getSavedVis)
    const isVisualizationLoading = useAppSelector(getIsVisualizationLoading)
    const visualizationLoadError = useAppSelector(getVisualizationLoadError)
    const visualizationId = useAppSelector(
        (state) => state.navigation.visualizationId
    )
    const hasUnappliedChanges = useHasUnappliedChanges()

    const displayedVis = useMemo(
        () =>
            isVisualizationEmpty(currentVis)
                ? currentVis
                : withDisplayTitles(currentVis, savedVis),
        [currentVis, savedVis]
    )

    const onRetryLoad = useCallback(() => {
        if (visualizationId !== 'new') {
            dispatch(tLoadSavedVisualization({ id: visualizationId }))
        }
    }, [dispatch, visualizationId])

    const onDataSorted = useCallback(
        (sorting: Sorting | undefined) => {
            dispatch(tSetCurrentVisSorting(sorting))
        },
        [dispatch]
    )

    const onColumnHeaderClick = useCallback(
        (dimensionId: string) => {
            dispatch(setUiActiveDimensionModal(dimensionId))
        },
        [dispatch]
    )

    const onUnauthorizedError = useCallback(
        (error: EngineError) => {
            dispatch(setUnauthorizedError(error))
        },
        [dispatch]
    )

    if (
        isVisualizationEmpty(currentVis) &&
        !isVisualizationLoading &&
        !visualizationLoadError
    ) {
        return <StartScreen />
    }

    return (
        <UnappliedChangesOverlay
            hasUnappliedChanges={hasUnappliedChanges}
            isVisualizationLoading={isVisualizationLoading}
        >
            <PluginWrapper
                /* The canvas is cleared on opening a visualization, also the
                 * same one again, or a new one; that and another vis type
                 * start over, at the default page size. A save reloads in
                 * place. */
                key={
                    isVisualizationEmpty(currentVis)
                        ? 'cleared'
                        : currentVis.type
                }
                isVisualizationLoading={isVisualizationLoading}
                visualization={displayedVis}
                visualizationLoadError={visualizationLoadError ?? undefined}
                onRetryLoad={onRetryLoad}
                onColumnHeaderClick={onColumnHeaderClick}
                onDataSorted={onDataSorted}
                onUnauthorizedError={onUnauthorizedError}
            />
        </UnappliedChangesOverlay>
    )
}

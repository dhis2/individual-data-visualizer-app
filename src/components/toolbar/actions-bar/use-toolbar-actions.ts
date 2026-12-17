import { eventVisualizationsApi } from '@api/event-visualizations-api'
import type { EngineError } from '@api/parse-engine-error'
import {
    preparePayloadForSave,
    preparePayloadForSaveAs,
} from '@dhis2/analytics'
import { useAlert } from '@dhis2/app-runtime'
import i18n from '@dhis2/d2-i18n'
import { useAppDispatch, useAppSelector } from '@hooks'
import { logger } from '@modules/logger'
import { toCurrentVis } from '@modules/visualization/current-vis'
import {
    isCurrentVisualizationPersisted,
    isSavedVisualization,
    isVisualizationEmpty,
    isVisualizationPersistable,
} from '@modules/visualization/guards'
import { getSaveableVisualization } from '@modules/visualization/save'
import { getVisualizationState } from '@modules/visualization/state'
import { getCurrentVis } from '@store/current-vis-slice'
import { setNavigationState } from '@store/navigation-slice'
import {
    getSavedVis,
    setSavedVisDisplayTexts,
    setSavedVisNameDescription,
} from '@store/saved-vis-slice'
import { tLoadSavedVisualization, tRequestNavigation } from '@store/thunks'
import type { CurrentVisualization, SavedVisualization } from '@types'
import { useCallback, useMemo, useState } from 'react'

type NameAndDescription = { name?: string; description?: string }

type PendingLegacyRename = NameAndDescription & {
    visualization: SavedVisualization
}

export const useToolbarActions = () => {
    const dispatch = useAppDispatch()

    const currentVis = useAppSelector(getCurrentVis)
    const savedVis = useAppSelector(getSavedVis)

    const [pendingLegacyRename, setPendingLegacyRename] =
        useState<PendingLegacyRename | null>(null)

    const { show: showAlert } = useAlert(
        ({ message }) => message,
        ({ options }) => options
    )

    const { isSaveEnabled, isSaveBlockedByLegacy } = useMemo(() => {
        if (!isVisualizationPersistable(currentVis)) {
            return { isSaveEnabled: false, isSaveBlockedByLegacy: false }
        }
        switch (getVisualizationState(savedVis, currentVis)) {
            case 'UNSAVED':
                // Brand-new vis — no existing record to overwrite; Save
                // routes through the SaveAs dialog to create the first
                // persisted copy.
                return { isSaveEnabled: true, isSaveBlockedByLegacy: false }
            case 'DIRTY': {
                /* Overwriting an existing saved vis. Requires update access
                 * and non-legacy status, both read from savedVis because
                 * `toCurrentVis` strips those fields. Re-saving a legacy vis
                 * in the new format would break older apps that still read
                 * it, so "Save as" is the only allowed path for those. */
                const canUpdate = Boolean(savedVis.access?.update)
                const isLegacy = Boolean(savedVis.legacy)
                return {
                    isSaveEnabled: canUpdate && !isLegacy,
                    isSaveBlockedByLegacy: canUpdate && isLegacy,
                }
            }
            default:
                return { isSaveEnabled: false, isSaveBlockedByLegacy: false }
        }
    }, [currentVis, savedVis])

    const isSaveAsEnabled = useMemo(() => {
        if (!isVisualizationPersistable(currentVis)) {
            return false
        }
        // Save As copies an existing saved visualization under a new name,
        // so it requires a savedVis to copy from. UNSAVED (brand-new) is
        // excluded — there is nothing to copy.
        const state = getVisualizationState(savedVis, currentVis)
        return state === 'SAVED' || state === 'DIRTY'
    }, [currentVis, savedVis])

    const onDelete = useCallback(() => {
        dispatch(setNavigationState({ visualizationId: 'new' }))

        showAlert({
            message: i18n.t('"{{- deletedObject}}" successfully deleted.', {
                deletedObject: savedVis.displayName,
            }),
            options: {
                success: true,
                duration: 2000,
            },
        })
    }, [dispatch, savedVis.displayName, showAlert])

    const onError = useCallback(
        (error: EngineError) => {
            logger.error(error)
            let message = error.message || i18n.t('An unknown error occurred.')

            switch (error.errorCode) {
                case 'E4030':
                    message = i18n.t(
                        "This visualization can't be deleted because it is used on one or more dashboards."
                    )
                    break
                case 'E1006':
                    message = i18n.t("You don't have sufficient permissions.")
                    break
                default:
                    break
            }

            const alertLevel = /50\d/.test(String(error.httpStatusCode))
                ? 'error'
                : 'warning'

            showAlert({
                message,
                options: {
                    [alertLevel]: true,
                },
            })
        },
        [showAlert]
    )

    const onNew = useCallback(
        () => dispatch(tRequestNavigation({ visualizationId: 'new' })),
        [dispatch]
    )

    const onOpen = useCallback(
        (id: string) => dispatch(tRequestNavigation({ visualizationId: id })),
        [dispatch]
    )

    // Existing visualization
    // the visualization is updated with only name and/or description from the rename dialog
    const onRename = useCallback(
        async ({ name, description }: NameAndDescription) => {
            if (!isSavedVisualization(savedVis)) {
                throw new Error('onRename called without a saved visualization')
            }

            const showRenameFailed = () =>
                showAlert({
                    message: i18n.t('Rename failed'),
                    options: {
                        critical: true,
                    },
                })

            // Get a fresh copy of the visualization, so nothing but name/description is changed
            const { data: visualization } = await dispatch(
                eventVisualizationsApi.endpoints.getVisualizationForUpdate.initiate(
                    savedVis.id,
                    { subscribe: false, forceRefetch: true }
                )
            )

            if (!visualization) {
                showRenameFailed()
                return
            }

            /* Updating a legacy visualization clears its legacy flag on the
             * backend, after which older apps can no longer save it. */
            if (visualization.legacy) {
                setPendingLegacyRename({ visualization, name, description })
                return
            }

            const { data } = await dispatch(
                eventVisualizationsApi.endpoints.renameVisualization.initiate({
                    visualization,
                    name,
                    description,
                })
            )

            if (data) {
                dispatch(setSavedVisNameDescription(data))

                showAlert({
                    message: i18n.t('Rename successful'),
                    options: {
                        success: true,
                        duration: 2000,
                    },
                })
            } else {
                showRenameFailed()
            }
        },
        [dispatch, savedVis, showAlert]
    )

    // Existing visualization
    const onSave = useCallback(async () => {
        if (isVisualizationEmpty(currentVis)) {
            throw new Error('onSave called with an empty visualization')
        }

        const { data, error } = await dispatch(
            eventVisualizationsApi.endpoints.updateVisualization.initiate(
                preparePayloadForSave({
                    visualization: getSaveableVisualization(
                        currentVis as SavedVisualization
                    ),
                    // name/description are stripped from currentVis, so read
                    // them from savedVis
                    name: savedVis.name,
                    description: savedVis.description,
                })
            )
        )

        if (data && isCurrentVisualizationPersisted(currentVis)) {
            // Reload the saved visualization after saving
            // here we should *not* update statistics
            dispatch(
                tLoadSavedVisualization({
                    id: currentVis.id,
                    updateStatistics: false,
                })
            )
        } else if (error) {
            onError(error as EngineError)
        }
    }, [dispatch, currentVis, savedVis, onError])

    const createCopy = useCallback(
        async (
            visualization: CurrentVisualization,
            nameAndDescription: NameAndDescription
        ) => {
            const { data, error } = await dispatch(
                eventVisualizationsApi.endpoints.createVisualization.initiate(
                    preparePayloadForSaveAs({
                        visualization: {
                            ...getSaveableVisualization(
                                visualization as SavedVisualization
                            ),
                            // XXX: this ideally should be done in preparePayloadForSaveAs
                            subscribers: [],
                        },
                        ...nameAndDescription,
                    })
                )
            )

            if (data) {
                /* Loaded before navigating, so the canvas reloads in place, as
                 * after a save, and keeps its page size */
                await dispatch(
                    tLoadSavedVisualization({
                        id: data,
                        updateStatistics: false,
                    })
                )
                dispatch(setNavigationState({ visualizationId: data }))
            } else if (error) {
                onError(error as EngineError)
            }
        },
        [dispatch, onError]
    )

    // New visualization
    // it can be a copy of an existing one, but a new id is returned
    const onSaveAs = useCallback(
        async (nameAndDescription: { name: string; description: string }) => {
            if (isVisualizationEmpty(currentVis)) {
                throw new Error('onSaveAs called with an empty visualization')
            }

            await createCopy(currentVis, nameAndDescription)
        },
        [currentVis, createCopy]
    )

    const onTranslationSaved = useCallback(async () => {
        if (!isSavedVisualization(savedVis)) {
            return
        }

        const { data, error } = await dispatch(
            eventVisualizationsApi.endpoints.getVisualizationDisplayTexts.initiate(
                savedVis.id,
                { subscribe: false, forceRefetch: true }
            )
        )

        if (data) {
            dispatch(setSavedVisDisplayTexts(data))
        } else if (error) {
            onError(error as EngineError)
        }
    }, [dispatch, savedVis, onError])

    const onCancelLegacyRename = useCallback(
        () => setPendingLegacyRename(null),
        []
    )

    // Copies the saved state, not the editor state: a rename leaves the layout alone
    const onConfirmLegacyRename = useCallback(async () => {
        if (!pendingLegacyRename) {
            return
        }

        const { visualization, ...nameAndDescription } = pendingLegacyRename

        setPendingLegacyRename(null)
        await createCopy(toCurrentVis(visualization), nameAndDescription)
    }, [pendingLegacyRename, createCopy])

    return {
        isSaveEnabled,
        isSaveBlockedByLegacy,
        isSaveAsEnabled,
        pendingLegacyRename,
        onCancelLegacyRename,
        onConfirmLegacyRename,
        onDelete,
        onError,
        onOpen,
        onNew,
        onRename,
        onSave,
        onSaveAs,
        onTranslationSaved,
    }
}

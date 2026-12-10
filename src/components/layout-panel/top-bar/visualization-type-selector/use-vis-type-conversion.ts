import { useSystemSettings } from '@components/app-wrapper/cached-data/app-cached-data-provider'
import { useAppDispatch, useAppStore, useMetadataStore } from '@hooks'
import { getDefaultItemsForDimension } from '@modules/dimension/default-items'
import { convertLayoutForVisType } from '@modules/layout'
import {
    setVisUiConfigItemsByDimension,
    setVisUiConfigLayout,
    setVisUiConfigVisualizationType,
    getVisUiConfigLayout,
    getVisUiConfigVisualizationType,
} from '@store/vis-ui-config-slice'
import type { DimensionMetadataItem, Layout, VisualizationType } from '@types'
import { useState } from 'react'

type Conversion = {
    targetVisType: VisualizationType
    convertedLayout: Layout
    defaultItemsByDimension: Record<string, string[]>
}

export type DefaultedDimension = {
    dimension: DimensionMetadataItem
    defaultItemNames: string[]
}

export type ConversionChanges = {
    discardedDimensions: DimensionMetadataItem[]
    defaultedDimensions: DefaultedDimension[]
}

export type ConfirmableVisType = Exclude<VisualizationType, 'LINE_LIST'>

type PendingConversion = ConversionChanges & {
    targetVisType: ConfirmableVisType
}

export const useVisTypeConversion = () => {
    const dispatch = useAppDispatch()
    const metadataStore = useMetadataStore()
    const { relativePeriod } = useSystemSettings()

    const store = useAppStore()

    const [pendingConversion, setPendingConversion] =
        useState<PendingConversion | null>(null)

    const applyConversion = ({
        targetVisType,
        convertedLayout,
        defaultItemsByDimension,
    }: Conversion) => {
        dispatch(setVisUiConfigLayout(convertedLayout))
        dispatch(setVisUiConfigVisualizationType(targetVisType))
        for (const [dimensionId, itemIds] of Object.entries(
            defaultItemsByDimension
        )) {
            dispatch(setVisUiConfigItemsByDimension({ dimensionId, itemIds }))
        }
    }

    const computeConversion = (targetVisType: VisualizationType) => {
        const state = store.getState()
        const { convertedLayout, invalidDimensionIds, emptyDimensionIds } =
            convertLayoutForVisType({
                layout: getVisUiConfigLayout(state),
                itemsByDimension: state.visUiConfig.itemsByDimension,
                targetVisType,
                getDimension: metadataStore.getDimensionMetadataItemOrThrow,
            })
        const defaultItemsByDimension: Record<string, string[]> = {}
        for (const id of emptyDimensionIds) {
            const defaultItems = getDefaultItemsForDimension(id, relativePeriod)
            if (defaultItems) {
                defaultItemsByDimension[id] = defaultItems
            }
        }
        const conversion: Conversion = {
            targetVisType,
            convertedLayout,
            defaultItemsByDimension,
        }
        return { conversion, invalidDimensionIds }
    }

    /* Returns whether the conversion waits for the user to confirm it. */
    const convertTo = (targetVisType: VisualizationType): boolean => {
        if (
            targetVisType === getVisUiConfigVisualizationType(store.getState())
        ) {
            return false
        }
        const { conversion, invalidDimensionIds } =
            computeConversion(targetVisType)
        const defaultedDimensions = Object.entries(
            conversion.defaultItemsByDimension
        ).map(([dimensionId, itemIds]) => ({
            dimension:
                metadataStore.getDimensionMetadataItemOrThrow(dimensionId),
            defaultItemNames: itemIds.map(
                (itemId) => metadataStore.getMetadataItemOrThrow(itemId).name
            ),
        }))
        const hasNothingToConfirm =
            invalidDimensionIds.length === 0 && defaultedDimensions.length === 0
        if (targetVisType === 'LINE_LIST' || hasNothingToConfirm) {
            applyConversion(conversion)
            return false
        }
        setPendingConversion({
            targetVisType,
            discardedDimensions: invalidDimensionIds.map(
                metadataStore.getDimensionMetadataItemOrThrow
            ),
            defaultedDimensions,
        })
        return true
    }

    /* The layout can change while the confirmation is open, so the conversion
     * is computed again from the current state. */
    const confirmConversion = () => {
        if (pendingConversion) {
            const { conversion } = computeConversion(
                pendingConversion.targetVisType
            )
            applyConversion(conversion)
            setPendingConversion(null)
        }
    }

    const cancelConversion = () => setPendingConversion(null)

    return {
        pendingConversion,
        convertTo,
        confirmConversion,
        cancelConversion,
    }
}

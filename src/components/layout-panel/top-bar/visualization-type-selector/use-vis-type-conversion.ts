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

export type ConversionChanges = {
    discardedDimensions: DimensionMetadataItem[]
    defaultedDimensions: {
        dimension: DimensionMetadataItem
        defaultItemNames: string[]
    }[]
}

type PendingConversion = Conversion & ConversionChanges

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

    const convertTo = (targetVisType: VisualizationType) => {
        const state = store.getState()
        if (targetVisType === getVisUiConfigVisualizationType(state)) {
            return
        }
        const layout = getVisUiConfigLayout(state)
        const { convertedLayout, invalidDimensionIds, emptyDimensionIds } =
            convertLayoutForVisType({
                layout,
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
        const defaultedDimensions = Object.entries(defaultItemsByDimension).map(
            ([dimensionId, itemIds]) => ({
                dimension:
                    metadataStore.getDimensionMetadataItemOrThrow(dimensionId),
                defaultItemNames: itemIds.map(
                    (itemId) =>
                        metadataStore.getMetadataItemOrThrow(itemId).name
                ),
            })
        )
        if (
            invalidDimensionIds.length === 0 &&
            defaultedDimensions.length === 0
        ) {
            applyConversion(conversion)
            return
        }
        setPendingConversion({
            ...conversion,
            discardedDimensions: [
                ...layout.columns,
                ...layout.rows,
                ...layout.filters,
            ]
                .filter((id) => invalidDimensionIds.includes(id))
                .map(metadataStore.getDimensionMetadataItemOrThrow),
            defaultedDimensions,
        })
    }

    const confirmConversion = () => {
        if (pendingConversion) {
            applyConversion(pendingConversion)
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

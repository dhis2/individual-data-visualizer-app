import {
    preparePayloadForSave,
    preparePayloadForSaveAs,
} from '@dhis2/analytics'
import { removeNonPersistedDimensionProperties } from '@modules/dimension/translation'
import type { CurrentVisualization, SavedVisualization } from '@types'

type NameAndDescription = { name?: string; description?: string }

export const getSaveableVisualization = (
    vis: SavedVisualization
): SavedVisualization => {
    const result: Partial<SavedVisualization> = {
        ...vis,
        columns: removeNonPersistedDimensionProperties(vis.columns),
        rows: removeNonPersistedDimensionProperties(vis.rows),
        filters: removeNonPersistedDimensionProperties(vis.filters),
    }
    // Remove legacy flag when saving — a legacy-loaded vis is re-saved in the new format.
    delete result.legacy
    return result as SavedVisualization
}

export const getSavePayload = (
    visualization: SavedVisualization,
    { name, description }: NameAndDescription
): SavedVisualization =>
    preparePayloadForSave({
        visualization: getSaveableVisualization(visualization),
        name,
        description,
    })

export const getSaveAsPayload = (
    visualization: CurrentVisualization,
    nameAndDescription: NameAndDescription
) =>
    preparePayloadForSaveAs({
        visualization: {
            ...getSaveableVisualization(visualization as SavedVisualization),
            // A copy starts with no subscribers
            subscribers: [],
        },
        ...nameAndDescription,
    })

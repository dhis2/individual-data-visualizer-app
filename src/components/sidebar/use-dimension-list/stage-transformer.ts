import { extractPlainDimensionId } from '@modules/dimension/ids'
import { defaultTransformer, type Transformer } from './default-transformer'

/* Every dimension of a stage is keyed `stageId.dimensionId`, but the stage
 * dimensions endpoint returns categories and category option group sets
 * without the stage prefix. */
export const createStageTransformer =
    (programStageId: string): Transformer =>
    (data) => {
        const { dimensions, nextPage } = defaultTransformer(data)
        return {
            dimensions: dimensions.map((dimension) => {
                const dimensionId = extractPlainDimensionId(dimension.id)
                return {
                    ...dimension,
                    id: `${programStageId}.${dimensionId}`,
                    dimensionId,
                    programStageId,
                }
            }),
            nextPage,
        }
    }

import { extractPlainDimensionId } from '@modules/dimension/ids'
import { isDimensionMetadataItem } from '@modules/metadata/item-guards'
import { isObject, isPopulatedString } from '@modules/utils/guards'
import type { DimensionMetadataItem, SingleQuery, ValueType } from '@types'

export type DimensionListPage = {
    dimensions: DimensionMetadataItem[]
    nextPage?: number
}

const getNextPage = (pager: Record<string, unknown>): number | undefined =>
    typeof pager.page === 'number' &&
    typeof pager.pageCount === 'number' &&
    pager.page < pager.pageCount
        ? pager.page + 1
        : undefined

const parseDimensionsResponse = (response: unknown): DimensionListPage => {
    if (
        !isObject(response) ||
        !('pager' in response) ||
        !('dimensions' in response)
    ) {
        throw new Error('Invalid response data')
    }
    const { pager, dimensions } = response
    if (
        !isObject(pager) ||
        typeof pager.page !== 'number' ||
        typeof pager.pageCount !== 'number' ||
        typeof pager.pageSize !== 'number' ||
        typeof pager.total !== 'number'
    ) {
        throw new Error('Invalid pager structure')
    }
    if (!Array.isArray(dimensions)) {
        throw new TypeError('Dimensions is not an array')
    }
    if (dimensions.length > 0 && !isDimensionMetadataItem(dimensions[0])) {
        throw new Error('Invalid dimension metadata items')
    }
    return { dimensions, nextPage: getNextPage(pager) }
}

const parseTrackedEntityTypeAttribute = (
    item: unknown,
    trackedEntityTypeId: string
): DimensionMetadataItem => {
    if (
        !isObject(item) ||
        !isObject(item.trackedEntityAttribute) ||
        !isPopulatedString(item.trackedEntityAttribute.id) ||
        !isPopulatedString(item.trackedEntityAttribute.name) ||
        !isPopulatedString(item.trackedEntityAttribute.valueType)
    ) {
        throw new Error('Invalid response data item')
    }
    const attributeId = item.trackedEntityAttribute.id
    return {
        ...item.trackedEntityAttribute,
        id: `${trackedEntityTypeId}.${attributeId}`,
        dimensionId: attributeId,
        name: item.trackedEntityAttribute.name,
        valueType: item.trackedEntityAttribute.valueType as ValueType,
        dimensionType: 'PROGRAM_ATTRIBUTE',
        trackedEntityTypeId,
    }
}

const parseTrackedEntityTypeResponse = (
    response: unknown,
    trackedEntityTypeId: string
): DimensionListPage => {
    if (
        !isObject(response) ||
        !Array.isArray(response.trackedEntityTypeAttributes)
    ) {
        throw new Error('Invalid response data')
    }
    return {
        dimensions: response.trackedEntityTypeAttributes.map((item) =>
            parseTrackedEntityTypeAttribute(item, trackedEntityTypeId)
        ),
    }
}

/* Every dimension of a stage is keyed `stageId.dimensionId`, but the stage
 * dimensions endpoint returns categories and category option group sets
 * without the stage prefix. */
const keyByStage = (
    dimension: DimensionMetadataItem,
    programStageId: string
): DimensionMetadataItem => {
    const dimensionId = extractPlainDimensionId(dimension.id)
    return {
        ...dimension,
        id: `${programStageId}.${dimensionId}`,
        dimensionId,
        programStageId,
    }
}

const keyByTrackedEntityType = (
    dimension: DimensionMetadataItem,
    trackedEntityTypeId: string
): DimensionMetadataItem => {
    const dimensionId = dimension.dimensionId ?? dimension.id
    return {
        ...dimension,
        id: `${trackedEntityTypeId}.${dimensionId}`,
        dimensionId,
        trackedEntityTypeId,
    }
}

const getStringParam = (query: SingleQuery, name: string) => {
    const value = query.params?.[name]
    return typeof value === 'string' ? value : undefined
}

/* A tracked entity type lists its own attributes; the dimensions endpoints
 * return a page of dimensions, keyed by the stage or tracked entity type the
 * query asks for. */
export const toDimensionListPage = (
    response: unknown,
    query: SingleQuery
): DimensionListPage => {
    if (query.resource === 'trackedEntityTypes' && query.id) {
        return parseTrackedEntityTypeResponse(response, String(query.id))
    }
    const page = parseDimensionsResponse(response)
    const programStageId = getStringParam(query, 'programStageId')
    const trackedEntityTypeId = getStringParam(query, 'trackedEntityType')
    if (programStageId) {
        return {
            ...page,
            dimensions: page.dimensions.map((dimension) =>
                keyByStage(dimension, programStageId)
            ),
        }
    }
    if (trackedEntityTypeId) {
        return {
            ...page,
            dimensions: page.dimensions.map((dimension) =>
                keyByTrackedEntityType(dimension, trackedEntityTypeId)
            ),
        }
    }
    return page
}

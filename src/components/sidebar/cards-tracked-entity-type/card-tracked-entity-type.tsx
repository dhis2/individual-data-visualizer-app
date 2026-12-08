import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import type { Transformer } from '@components/sidebar/use-dimension-list'
import { useDimensionList } from '@components/sidebar/use-dimension-list'
import type { DimensionListBaseQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import { getTrackedEntityTypeFixedDimensions } from '@modules/dimension/fixed'
import { getAggregatableDimensionFields } from '@modules/query'
import { isObject, isPopulatedString } from '@modules/utils/guards'
import type {
    DimensionMetadataItem,
    DimensionType,
    MetadataItem,
    ValueType,
} from '@types'
import { useCallback, type FC, useMemo } from 'react'

type CardTrackedEntityTypeProps = {
    trackedEntityType: MetadataItem
}

const CARD_AND_LIST_KEY = 'tracked-entity-type'
const DIMENSION_TYPES: readonly DimensionType[] = ['PROGRAM_ATTRIBUTE']

const transformItem = (
    item: unknown,
    trackedEntityTypeId: string
): DimensionMetadataItem => {
    if (
        isObject(item) &&
        'trackedEntityAttribute' in item &&
        isObject(item.trackedEntityAttribute) &&
        'id' in item.trackedEntityAttribute &&
        'name' in item.trackedEntityAttribute &&
        'valueType' in item.trackedEntityAttribute &&
        isPopulatedString(item.trackedEntityAttribute.id) &&
        isPopulatedString(item.trackedEntityAttribute.name) &&
        isPopulatedString(item.trackedEntityAttribute.valueType)
    ) {
        const attrId = item.trackedEntityAttribute.id
        return {
            ...item.trackedEntityAttribute,
            id: `${trackedEntityTypeId}.${attrId}`,
            dimensionId: attrId,
            name: item.trackedEntityAttribute.name,
            valueType: item.trackedEntityAttribute.valueType as ValueType,
            dimensionType: 'PROGRAM_ATTRIBUTE',
            trackedEntityTypeId,
        }
    } else {
        throw new Error('Invalid response data item')
    }
}

export const transformTrackedEntityTypeAttributes = (
    data: unknown,
    trackedEntityTypeId: string
): ReturnType<Transformer> => {
    if (
        isObject(data) &&
        'trackedEntityTypeAttributes' in data &&
        Array.isArray(data.trackedEntityTypeAttributes)
    ) {
        const dimensions = data.trackedEntityTypeAttributes.map((item) =>
            transformItem(item, trackedEntityTypeId)
        )
        return { dimensions, nextPage: null }
    } else {
        throw new Error('Invalid response data')
    }
}

export const CardTrackedEntityType: FC<CardTrackedEntityTypeProps> = ({
    trackedEntityType,
}) => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const title = i18n.t('{{- name}} registration', {
        name: trackedEntityType.name,
    })
    const fixedDimensions = useMemo(
        () => getTrackedEntityTypeFixedDimensions(trackedEntityType),
        [trackedEntityType]
    )
    const fixedDimensionIdLookup = useMemo(
        () => new Set(fixedDimensions.map((dimension) => dimension.id)),
        [fixedDimensions]
    )
    const baseQuery = useMemo<DimensionListBaseQuery>(
        () => ({
            resource: 'trackedEntityTypes',
            id: trackedEntityType.id,
            params: {
                paging: false,
                fields: [
                    'id',
                    `${displayNameProperty}~rename(name)`,
                    `trackedEntityTypeAttributes[trackedEntityAttribute[${getAggregatableDimensionFields(displayNameProperty)},optionSet]]`,
                ],
            },
        }),
        [trackedEntityType.id, displayNameProperty]
    )
    const transformer = useCallback<Transformer>(
        (data) =>
            transformTrackedEntityTypeAttributes(data, trackedEntityType.id),
        [trackedEntityType.id]
    )
    const listProps = useDimensionList({
        dimensionListKey: CARD_AND_LIST_KEY,
        baseQuery,
        dimensionTypes: DIMENSION_TYPES,
        fixedDimensions,
        transformer,
    })
    const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = useCallback(
        (dimension) =>
            dimension.trackedEntityTypeId === trackedEntityType.id &&
            (fixedDimensionIdLookup.has(dimension.id) ||
                dimension.dimensionType === 'PROGRAM_ATTRIBUTE'),
        [trackedEntityType.id, fixedDimensionIdLookup]
    )
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)

    return (
        <DimensionCard
            dimensionCardKey={CARD_AND_LIST_KEY}
            title={title}
            isDisabledByFilter={listProps.isDisabledByFilter}
            selectedCount={selectedCount}
        >
            <DimensionList
                dimensionCardKey={CARD_AND_LIST_KEY}
                {...listProps}
            />
        </DimensionCard>
    )
}

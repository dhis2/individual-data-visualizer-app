import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import {
    useDimensionListResult,
    useFetchedOnceDimensions,
} from '@components/sidebar/use-dimension-list'
import type { DimensionListBaseQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import { getTrackedEntityTypeFixedDimensions } from '@modules/dimension/fixed'
import { getAggregatableDimensionFields } from '@modules/query'
import type { DimensionType, MetadataItem } from '@types'
import { useCallback, type FC, useMemo } from 'react'

type CardTrackedEntityTypeProps = {
    trackedEntityType: MetadataItem
}

const CARD_AND_LIST_KEY = 'tracked-entity-type'
const DIMENSION_TYPES: readonly DimensionType[] = ['PROGRAM_ATTRIBUTE']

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
    const fetched = useFetchedOnceDimensions({
        listKey: CARD_AND_LIST_KEY,
        baseQuery,
    })
    const listProps = useDimensionListResult({
        fixedDimensions,
        dimensionTypes: DIMENSION_TYPES,
        fetched,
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
            searchResults={listProps.searchResults}
            selectedCount={selectedCount}
        >
            <DimensionList
                dimensionCardKey={CARD_AND_LIST_KEY}
                {...listProps}
            />
        </DimensionCard>
    )
}

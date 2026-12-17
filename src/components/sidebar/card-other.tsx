import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import {
    useDimensionListResult,
    usePagedDimensions,
} from '@components/sidebar/use-dimension-list'
import { getOtherDimensionsQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import type { DimensionType } from '@types'
import { type FC, useMemo } from 'react'

const CARD_AND_LIST_KEY = 'other'
const DIMENSION_TYPES: readonly DimensionType[] = [
    'ORGANISATION_UNIT_GROUP_SET',
]

const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = (
    selectedDimension
) => selectedDimension.dimensionType === 'ORGANISATION_UNIT_GROUP_SET'

export const CardOther: FC = () => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const baseQuery = useMemo(
        () => getOtherDimensionsQuery(displayNameProperty),
        [displayNameProperty]
    )
    const fetched = usePagedDimensions({
        listKey: CARD_AND_LIST_KEY,
        baseQuery,
        dimensionTypes: DIMENSION_TYPES,
    })
    const listProps = useDimensionListResult({
        dimensionTypes: DIMENSION_TYPES,
        fetched,
    })
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)

    if (listProps.isEntireListEmpty) {
        return null
    }

    return (
        <DimensionCard
            dimensionCardKey={CARD_AND_LIST_KEY}
            title={i18n.t('Other')}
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

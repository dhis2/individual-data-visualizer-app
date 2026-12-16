import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import {
    useDimensionList,
    type UseDimensionListResult,
} from '@components/sidebar/use-dimension-list'
import { getOtherDimensionsQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import type { DimensionType } from '@types'
import { type FC, useMemo, useState } from 'react'

const CARD_AND_LIST_KEY = 'other'
const DIMENSION_TYPES: readonly DimensionType[] = [
    'ORGANISATION_UNIT_GROUP_SET',
]

const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = (
    selectedDimension
) => selectedDimension.dimensionType === 'ORGANISATION_UNIT_GROUP_SET'

const getHasItems = ({
    dimensions,
    hasNoData,
}: UseDimensionListResult): boolean | undefined => {
    if (dimensions.length > 0) {
        return true
    }
    if (hasNoData) {
        return false
    }
    return undefined
}

/* The list is the same for every data source, so once a response tells
 * whether it has items, that answer holds for the rest of the session. */
export const CardOther: FC = () => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const [knownHasItems, setKnownHasItems] = useState<boolean>()
    const baseQuery = useMemo(
        () =>
            knownHasItems === false
                ? undefined
                : getOtherDimensionsQuery(displayNameProperty),
        [knownHasItems, displayNameProperty]
    )
    const listProps = useDimensionList({
        dimensionListKey: CARD_AND_LIST_KEY,
        baseQuery,
        dimensionTypes: DIMENSION_TYPES,
    })
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)

    const hasItems = knownHasItems ?? getHasItems(listProps)
    if (knownHasItems === undefined && hasItems !== undefined) {
        setKnownHasItems(hasItems)
    }

    if (hasItems !== true) {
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

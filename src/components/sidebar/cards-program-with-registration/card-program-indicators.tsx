import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import { useDimensionList } from '@components/sidebar/use-dimension-list'
import { getEnrollmentProgramIndicatorQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import { useProgramIndicatorsDisabledMessage } from '@components/sidebar/use-program-indicators-disabled-message'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import type { DimensionType, Program } from '@types'
import { useCallback, useMemo, type FC } from 'react'

type CardProgramIndicatorsProps = {
    program: Program
}

const CARD_AND_LIST_KEY = 'enrollment-program-indicators'
const DIMENSION_TYPES: readonly DimensionType[] = ['PROGRAM_INDICATOR']

export const CardProgramIndicators: FC<CardProgramIndicatorsProps> = ({
    program,
}) => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()

    const baseQuery = useMemo(
        () =>
            getEnrollmentProgramIndicatorQuery(program.id, displayNameProperty),
        [program.id, displayNameProperty]
    )
    const listProps = useDimensionList({
        dimensionListKey: CARD_AND_LIST_KEY,
        baseQuery,
        dimensionTypes: DIMENSION_TYPES,
    })
    const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = useCallback(
        (dimension) =>
            dimension.dimensionType === 'PROGRAM_INDICATOR' &&
            dimension.programId === program.id,
        [program.id]
    )
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)
    const disabledMessage = useProgramIndicatorsDisabledMessage()

    return (
        <DimensionCard
            dimensionCardKey={CARD_AND_LIST_KEY}
            title={i18n.t('Program indicators')}
            isDisabledByFilter={listProps.isDisabledByFilter}
            selectedCount={selectedCount}
        >
            <DimensionList
                dimensionCardKey={CARD_AND_LIST_KEY}
                {...listProps}
                program={program}
                disabledMessage={disabledMessage}
            />
        </DimensionCard>
    )
}

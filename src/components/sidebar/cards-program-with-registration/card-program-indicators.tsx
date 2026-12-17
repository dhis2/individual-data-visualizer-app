import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import { ProgramIndicatorsNotice } from '@components/sidebar/program-indicators-notice'
import { useDimensionList } from '@components/sidebar/use-dimension-list'
import { getEnrollmentProgramIndicatorQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import { useSearchResults } from '@components/sidebar/use-dimension-list/search-results'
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

    const searchResults = useSearchResults(listProps)
    return (
        <DimensionCard
            dimensionCardKey={CARD_AND_LIST_KEY}
            title={i18n.t('Program indicators')}
            isDisabledByFilter={listProps.isDisabledByFilter}
            searchResults={searchResults}
            selectedCount={selectedCount}
        >
            <ProgramIndicatorsNotice />
            <DimensionList
                dimensionCardKey={CARD_AND_LIST_KEY}
                {...listProps}
                program={program}
            />
        </DimensionCard>
    )
}

import { DimensionCard } from '@components/sidebar/dimension-card'
import { computeIsDisabledByFilter } from '@components/sidebar/use-dimension-list'
import { getStageDimensionsQueryTemplate } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import { STAGE_FIXED_DIMENSION_TYPES } from '@constants/dimensions'
import i18n from '@dhis2/d2-i18n'
import { useAppSelector, useCurrentUser } from '@hooks'
import { isStageDimensionType } from '@modules/dimension/dimension-type'
import { isPopulatedString } from '@modules/utils/guards'
import { getFilter } from '@store/dimensions-selection-slice'
import type { DataSourceProgramWithRegistration } from '@types'
import { type FC, useCallback, useMemo } from 'react'
import { ProgramStageSubsection } from './program-stage-subsection'

type CardEventProps = {
    program: DataSourceProgramWithRegistration
}

export const CardEvent: FC<CardEventProps> = ({ program }) => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const filter = useAppSelector(getFilter)
    const stageQueryWithoutStageId = useMemo(
        () => getStageDimensionsQueryTemplate(displayNameProperty),
        [displayNameProperty]
    )
    const isDisabledByFilter = useMemo(
        () =>
            computeIsDisabledByFilter(
                stageQueryWithoutStageId,
                filter,
                STAGE_FIXED_DIMENSION_TYPES
            ),
        [stageQueryWithoutStageId, filter]
    )
    const stageIdLookup = useMemo(
        () =>
            new Set(
                program.programStages!.map((programStage) => programStage.id)
            ),
        [program.programStages]
    )
    const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = useCallback(
        (dimension) =>
            isStageDimensionType(dimension.dimensionType) &&
            isPopulatedString(dimension.programStageId) &&
            stageIdLookup.has(dimension.programStageId),
        [stageIdLookup]
    )
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)
    return (
        <DimensionCard
            dimensionCardKey="event-with-registration"
            title={program.displayEventLabel ?? i18n.t('Event data')}
            withSubSections
            isDisabledByFilter={isDisabledByFilter}
            selectedCount={selectedCount}
        >
            {program.programStages!.map((stage) => (
                <ProgramStageSubsection
                    program={program}
                    programStage={stage}
                    key={stage.id}
                />
            ))}
        </DimensionCard>
    )
}

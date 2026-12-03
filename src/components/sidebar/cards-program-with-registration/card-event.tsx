import { DimensionCard } from '@components/sidebar/dimension-card'
import { EVENT_WITH_REGISTRATION_FIXED_DIMENSION_TYPES } from '@components/sidebar/get-event-fixed-dimensions'
import { computeIsDisabledByFilter } from '@components/sidebar/use-dimension-list'
import { getStageDimensionsQueryTemplate } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useAppSelector, useCurrentUser } from '@hooks'
import { isPopulatedString } from '@modules/utils/guards'
import { getFilter } from '@store/dimensions-selection-slice'
import type { DataSourceProgramWithRegistration, DimensionType } from '@types'
import { type FC, useCallback, useMemo } from 'react'
import { ProgramStageSubsection } from './program-stage-subsection'

type CardEventProps = {
    program: DataSourceProgramWithRegistration
}

const EVENT_DIMENSION_TYPES = new Set<DimensionType>(
    EVENT_WITH_REGISTRATION_FIXED_DIMENSION_TYPES
).add('DATA_ELEMENT')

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
                EVENT_WITH_REGISTRATION_FIXED_DIMENSION_TYPES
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
            EVENT_DIMENSION_TYPES.has(dimension.dimensionType) &&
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

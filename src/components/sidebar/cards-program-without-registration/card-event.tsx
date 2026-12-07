import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import { useDimensionList } from '@components/sidebar/use-dimension-list'
import { getStageDimensionsQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import { createStageTransformer } from '@components/sidebar/use-dimension-list/stage-transformer'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import { isStageDimensionType } from '@modules/dimension/dimension-type'
import { getStageFixedDimensions } from '@modules/dimension/fixed'
import type { DataSourceProgramWithoutRegistration, ProgramStage } from '@types'
import { type FC, useCallback, useMemo } from 'react'

type CardEventProps = {
    program: DataSourceProgramWithoutRegistration
}
const CARD_AND_LIST_KEY = 'event-without-registration'

export const getProgramStage = (
    program: DataSourceProgramWithoutRegistration
): ProgramStage => {
    const programStage = program.programStages?.[0]

    if (!programStage) {
        throw new Error(`No programStage found for program "${program.id}"`)
    }

    return programStage
}

export const CardEvent: FC<CardEventProps> = ({ program }) => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const programStage = useMemo<ProgramStage>(
        () => getProgramStage(program),
        [program]
    )
    const fixedDimensions = useMemo(
        () => getStageFixedDimensions(program, programStage),
        [program, programStage]
    )
    const baseQuery = useMemo(
        () => getStageDimensionsQuery(programStage.id, displayNameProperty),
        [programStage.id, displayNameProperty]
    )
    const transformer = useMemo(
        () => createStageTransformer(programStage.id),
        [programStage.id]
    )
    const listProps = useDimensionList({
        dimensionListKey: CARD_AND_LIST_KEY,
        fixedDimensions,
        baseQuery,
        dimensionTypes: STAGE_DIMENSION_TYPES,
        transformer,
    })
    const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = useCallback(
        (dimension) =>
            isStageDimensionType(dimension.dimensionType) &&
            dimension.programStageId === programStage.id,
        [programStage.id]
    )
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)

    return (
        <DimensionCard
            dimensionCardKey={CARD_AND_LIST_KEY}
            title={program.displayEventLabel ?? i18n.t('Event')}
            isDisabledByFilter={listProps.isDisabledByFilter}
            selectedCount={selectedCount}
        >
            <DimensionList
                dimensionCardKey={CARD_AND_LIST_KEY}
                {...listProps}
                program={program}
                programStage={programStage}
            />
        </DimensionCard>
    )
}

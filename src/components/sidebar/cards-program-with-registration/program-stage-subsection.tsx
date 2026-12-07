import {
    DimensionList,
    DimensionsCardSubsection,
} from '@components/sidebar/dimension-card'
import { useDimensionList } from '@components/sidebar/use-dimension-list'
import { getStageDimensionsQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import { createStageTransformer } from '@components/sidebar/use-dimension-list/stage-transformer'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import { useCurrentUser } from '@hooks'
import { isStageDimensionType } from '@modules/dimension/dimension-type'
import { getStageFixedDimensions } from '@modules/dimension/fixed'
import type {
    DataSourceProgramWithRegistration,
    DimensionListKey,
    ProgramStage,
} from '@types'
import { useCallback, useMemo, type FC } from 'react'

export const ProgramStageSubsection: FC<{
    program: DataSourceProgramWithRegistration
    programStage: ProgramStage
}> = ({ program, programStage }) => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const dimensionListKey: DimensionListKey = `stage-${programStage.id}`
    const baseQuery = useMemo(
        () => getStageDimensionsQuery(programStage.id, displayNameProperty),
        [programStage.id, displayNameProperty]
    )
    const fixedDimensions = useMemo(
        () => getStageFixedDimensions(program, programStage),
        [program, programStage]
    )
    const transformer = useMemo(
        () => createStageTransformer(programStage.id),
        [programStage.id]
    )
    const listProps = useDimensionList({
        dimensionListKey,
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
        <DimensionsCardSubsection
            dimensionSubsectionKey={programStage.id}
            title={programStage.displayProgramStageLabel ?? programStage.name}
            isDisabled={listProps.isDisabledByFilter}
            selectedCount={selectedCount}
        >
            <DimensionList
                dimensionCardKey="event-with-registration"
                dimensionSubsectionKey={programStage.id}
                {...listProps}
                program={program}
                programStage={programStage}
            />
        </DimensionsCardSubsection>
    )
}

import {
    DimensionList,
    DimensionsCardSubsection,
} from '@components/sidebar/dimension-card'
import {
    useDimensionListResult,
    usePagedDimensions,
} from '@components/sidebar/use-dimension-list'
import { getStageDimensionsQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import type { SearchResults } from '@components/sidebar/use-dimension-list/search-results'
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
import { useCallback, useEffect, useMemo, type FC } from 'react'

export const ProgramStageSubsection: FC<{
    program: DataSourceProgramWithRegistration
    programStage: ProgramStage
    onSearchResults: (stageId: string, results: SearchResults) => void
}> = ({ program, programStage, onSearchResults }) => {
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
    const fetched = usePagedDimensions({
        listKey: dimensionListKey,
        baseQuery,
        dimensionTypes: STAGE_DIMENSION_TYPES,
    })
    const listProps = useDimensionListResult({
        fixedDimensions,
        dimensionTypes: STAGE_DIMENSION_TYPES,
        fetched,
    })
    const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = useCallback(
        (dimension) =>
            isStageDimensionType(dimension.dimensionType) &&
            dimension.programStageId === programStage.id,
        [programStage.id]
    )
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)
    const { searchResults } = listProps
    useEffect(() => {
        onSearchResults(programStage.id, searchResults)
    }, [onSearchResults, programStage.id, searchResults])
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

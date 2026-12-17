import { DimensionCard } from '@components/sidebar/dimension-card'
import { computeIsDisabledByFilter } from '@components/sidebar/use-dimension-list'
import {
    combineSearchResults,
    type SearchResults,
} from '@components/sidebar/use-dimension-list/search-results'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import {
    STAGE_DIMENSION_TYPES,
    STAGE_FIXED_DIMENSION_TYPES,
} from '@constants/dimensions'
import i18n from '@dhis2/d2-i18n'
import { useAppSelector } from '@hooks'
import { isStageDimensionType } from '@modules/dimension/dimension-type'
import { isPopulatedString } from '@modules/utils/guards'
import { getFilter } from '@store/dimensions-selection-slice'
import type { DataSourceProgramWithRegistration } from '@types'
import { type FC, useCallback, useMemo, useState } from 'react'
import { ProgramStageSubsection } from './program-stage-subsection'

const DIMENSION_TYPES = [
    ...STAGE_DIMENSION_TYPES,
    ...STAGE_FIXED_DIMENSION_TYPES,
]

type CardEventProps = {
    program: DataSourceProgramWithRegistration
}

export const CardEvent: FC<CardEventProps> = ({ program }) => {
    const filter = useAppSelector(getFilter)
    const isDisabledByFilter = useMemo(
        () => computeIsDisabledByFilter(filter, DIMENSION_TYPES),
        [filter]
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
    const [searchResultsByStage, setSearchResultsByStage] = useState<
        Partial<Record<string, SearchResults>>
    >({})
    const handleStageSearchResults = useCallback(
        (stageId: string, results: SearchResults) =>
            setSearchResultsByStage((previous) =>
                previous[stageId] === results
                    ? previous
                    : { ...previous, [stageId]: results }
            ),
        []
    )
    const searchResults = combineSearchResults(
        program.programStages!.map((stage) => searchResultsByStage[stage.id])
    )
    return (
        <DimensionCard
            dimensionCardKey="event-with-registration"
            title={program.displayEventLabel ?? i18n.t('Event data')}
            withSubSections
            isDisabledByFilter={isDisabledByFilter}
            selectedCount={selectedCount}
            searchResults={searchResults}
        >
            {program.programStages!.map((stage) => (
                <ProgramStageSubsection
                    program={program}
                    programStage={stage}
                    onSearchResults={handleStageSearchResults}
                    key={stage.id}
                />
            ))}
        </DimensionCard>
    )
}

import {
    DimensionCard,
    DimensionList,
} from '@components/sidebar/dimension-card'
import {
    useDimensionListResult,
    usePagedDimensions,
} from '@components/sidebar/use-dimension-list'
import { getProgramAttributeQuery } from '@components/sidebar/use-dimension-list/query-helpers'
import {
    useSelectedDimensionCount,
    type UseSelectedDimensionCountMatchFn,
} from '@components/sidebar/use-selected-dimension-count'
import i18n from '@dhis2/d2-i18n'
import { useCurrentUser } from '@hooks'
import { getTrackedEntityTypeFixedDimensions } from '@modules/dimension/fixed'
import type { DataSourceProgramWithRegistration, DimensionType } from '@types'
import { useCallback, useMemo, type FC } from 'react'

const DIMENSION_TYPES: readonly DimensionType[] = ['PROGRAM_ATTRIBUTE']

type CardTrackedEntityTypeProps = {
    program: DataSourceProgramWithRegistration
}

const CARD_AND_LIST_KEY = 'program-tracked-entity-type'

export const CardTrackedEntityType: FC<CardTrackedEntityTypeProps> = ({
    program,
}) => {
    const {
        settings: { displayNameProperty },
    } = useCurrentUser()
    const title = i18n.t('{{- name}} registration', {
        name:
            program.displayTrackedEntityAttributeLabel ??
            program.trackedEntityType.name,
    })
    const fixedDimensions = useMemo(
        () => getTrackedEntityTypeFixedDimensions(program.trackedEntityType),
        [program.trackedEntityType]
    )
    const baseQuery = useMemo(
        () =>
            getProgramAttributeQuery(
                program.id,
                program.trackedEntityType.id,
                displayNameProperty
            ),
        [program.id, program.trackedEntityType.id, displayNameProperty]
    )
    const fetched = usePagedDimensions({
        listKey: CARD_AND_LIST_KEY,
        baseQuery,
        dimensionTypes: DIMENSION_TYPES,
    })
    const listProps = useDimensionListResult({
        fixedDimensions,
        dimensionTypes: DIMENSION_TYPES,
        fetched,
    })
    const isSelectedMatchFn: UseSelectedDimensionCountMatchFn = useCallback(
        (selectedDimension) => {
            if (selectedDimension.id === `${program.trackedEntityType.id}.ou`) {
                return true
            }
            return (
                selectedDimension.dimensionType === 'PROGRAM_ATTRIBUTE' &&
                selectedDimension.trackedEntityTypeId ===
                    program.trackedEntityType.id
            )
        },
        [program.trackedEntityType.id]
    )
    const selectedCount = useSelectedDimensionCount(isSelectedMatchFn)
    return (
        <DimensionCard
            dimensionCardKey={CARD_AND_LIST_KEY}
            title={title}
            isDisabledByFilter={listProps.isDisabledByFilter}
            searchResults={listProps.searchResults}
            selectedCount={selectedCount}
        >
            <DimensionList
                dimensionCardKey={CARD_AND_LIST_KEY}
                {...listProps}
                program={program}
            />
        </DimensionCard>
    )
}

import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import {
    useAppDispatch,
    useAppSelector,
    useCrossTetMismatch,
    useMetadataItem,
} from '@hooks'
import {
    isDataSourceProgramWithRegistration,
    isDataSourceTrackedEntityType,
} from '@modules/data-source'
import {
    getDataSourceId,
    getFilter,
    getSearchTerm,
    setDimensionCardCollapsed,
} from '@store/dimensions-selection-slice'
import { getVisUiConfigVisualizationType } from '@store/vis-ui-config-slice'
import type { DimensionCardKey, MetadataItem } from '@types'
import { useEffect, useRef } from 'react'

/* Auto-collapse of sidebar cards whose dimensions can't currently be used:
 * a cross-TET conflict (the data source's TET differs from the layout's)
 * collapses the affected program/TET cards, and program-indicator cards
 * collapse outside line list. The dimensions are also blocked at the item
 * level (see getDimensionLayoutBlockedMessage in modules/dimension). A card
 * that has results for the search or filter stays open, so they can be
 * found. */

const EMPTY_CROSS_TET_CARDS: ReadonlySet<DimensionCardKey> = Object.freeze(
    new Set<DimensionCardKey>()
)
const PROGRAM_WITH_REGISTRATION_CROSS_TET_CARDS: ReadonlySet<DimensionCardKey> =
    Object.freeze(
        new Set<DimensionCardKey>([
            'program-tracked-entity-type',
            'enrollment',
            'event-with-registration',
            'enrollment-program-indicators',
        ])
    )
const TRACKED_ENTITY_TYPE_CROSS_TET_CARDS: ReadonlySet<DimensionCardKey> =
    Object.freeze(new Set<DimensionCardKey>(['tracked-entity-type']))

/* Program-indicator cards are only usable in LINE_LIST; outside it they
 * auto-collapse (their items are also blocked at the item level). */
const PROGRAM_INDICATOR_CARDS: ReadonlySet<DimensionCardKey> = Object.freeze(
    new Set<DimensionCardKey>([
        'enrollment-program-indicators',
        'event-program-indicators',
    ])
)

const getCrossTetAffectedCards = (
    dataSource: MetadataItem | undefined
): ReadonlySet<DimensionCardKey> => {
    if (isDataSourceProgramWithRegistration(dataSource)) {
        return PROGRAM_WITH_REGISTRATION_CROSS_TET_CARDS
    }
    if (isDataSourceTrackedEntityType(dataSource)) {
        return TRACKED_ENTITY_TYPE_CROSS_TET_CARDS
    }
    return EMPTY_CROSS_TET_CARDS
}

export const useIsCardCrossTetBlocked = (cardId: DimensionCardKey): boolean => {
    const dataSourceId = useAppSelector(getDataSourceId)
    const dataSource = useMetadataItem(dataSourceId)
    const mismatch = useCrossTetMismatch()
    return !!mismatch && getCrossTetAffectedCards(dataSource).has(cardId)
}

const useIsCardCollapsedByVisType = (cardId: DimensionCardKey): boolean => {
    const visualizationType = useAppSelector(getVisUiConfigVisualizationType)
    return (
        PROGRAM_INDICATOR_CARDS.has(cardId) && visualizationType !== 'LINE_LIST'
    )
}

export type SearchResults = 'pending' | 'found' | 'notFound'

/* Pending while the list still shows the items of an earlier search or
 * filter. */
export const useSearchResults = ({
    dimensions,
    isSettled,
    resolvedSearchTerm,
    resolvedFilter,
}: UseDimensionListResult): SearchResults => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    if (
        !isSettled ||
        resolvedSearchTerm !== searchTerm ||
        resolvedFilter !== filter
    ) {
        return 'pending'
    }
    return dimensions.length > 0 ? 'found' : 'notFound'
}

/* The results of a card with several lists: pending until every list has
 * reported results for the current search and filter. */
export const combineSearchResults = (
    results: ReadonlyArray<SearchResults | undefined>
): SearchResults => {
    if (
        results.length === 0 ||
        results.some((result) => result === undefined || result === 'pending')
    ) {
        return 'pending'
    }
    return results.includes('found') ? 'found' : 'notFound'
}

/* Undefined while the card waits for the results of the search or filter:
 * the card then keeps its state, so it doesn't collapse and open again. */
export const useShouldAutoCollapseCard = (
    cardId: DimensionCardKey,
    searchResults: SearchResults | undefined
): boolean | undefined => {
    const isCrossTetBlocked = useIsCardCrossTetBlocked(cardId)
    const isCollapsedByVisType = useIsCardCollapsedByVisType(cardId)
    const isSearchOrFilterActive = useAppSelector(
        (state) => getSearchTerm(state) !== '' || getFilter(state) !== null
    )
    if (!isCrossTetBlocked && !isCollapsedByVisType) {
        return false
    }
    if (!isSearchOrFilterActive) {
        return true
    }
    if (searchResults === undefined || searchResults === 'pending') {
        return undefined
    }
    return searchResults === 'notFound'
}

/* Syncs a card's collapsed state to whether it is auto-collapsible: collapses
 * when a reason (cross-TET conflict, or program indicators outside line list)
 * becomes active, and re-expands when all reasons clear. It only dispatches
 * when that outcome changes, so a manual toggle in between is left
 * untouched. */
export const useSyncAutoCollapse = (
    cardId: DimensionCardKey,
    searchResults: SearchResults | undefined
): void => {
    const dispatch = useAppDispatch()
    const shouldAutoCollapse = useShouldAutoCollapseCard(cardId, searchResults)
    const appliedRef = useRef<boolean>(undefined)
    useEffect(() => {
        if (
            shouldAutoCollapse === undefined ||
            shouldAutoCollapse === appliedRef.current
        ) {
            return
        }
        appliedRef.current = shouldAutoCollapse
        dispatch(
            setDimensionCardCollapsed({
                cardKey: cardId,
                collapsed: shouldAutoCollapse,
            })
        )
    }, [shouldAutoCollapse, cardId, dispatch])
}

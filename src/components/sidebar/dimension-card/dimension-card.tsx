import { useSyncAutoCollapse } from '@components/sidebar/sidebar-availability'
import type { SearchResults } from '@components/sidebar/use-dimension-list/search-results'
import { useAppDispatch, useAppSelector } from '@hooks'
import {
    addDimensionCardCollapsedState,
    isDimensionCardCollapsed,
    removeDimensionCardCollapsedState,
    toggleDimensionCardIsCollapsed,
} from '@store/dimensions-selection-slice'
import type { DimensionCardKey } from '@types'
import cx from 'classnames'
import { useCallback, useEffect, type ReactNode, type FC } from 'react'
import { DimensionCardHeader } from './dimension-card-header'
import classes from './styles/dimension-card.module.css'

type DimensionCardProps = {
    dimensionCardKey: DimensionCardKey
    title: string
    selectedCount?: number
    children: ReactNode
    withSubSections?: boolean
    isDisabledByFilter?: boolean
    /* For a card that can be auto-collapsed: whether its lists have results
     * for the current search and filter */
    searchResults?: SearchResults
}

export const DimensionCard: FC<DimensionCardProps> = ({
    dimensionCardKey,
    title,
    selectedCount = 0,
    children,
    withSubSections = false,
    isDisabledByFilter = false,
    searchResults,
}) => {
    const dispatch = useAppDispatch()
    const isCollapsed = useAppSelector((state) =>
        isDimensionCardCollapsed(state, dimensionCardKey)
    )

    const handleToggle = useCallback(() => {
        dispatch(toggleDimensionCardIsCollapsed(dimensionCardKey))
    }, [dispatch, dimensionCardKey])

    useEffect(() => {
        dispatch(addDimensionCardCollapsedState(dimensionCardKey))
        return () => {
            dispatch(removeDimensionCardCollapsedState(dimensionCardKey))
        }
    }, [dispatch, dimensionCardKey])

    /* Declared after the register effect above so that, on mount, the card is
     * registered before this syncs its auto-collapsed state. */
    useSyncAutoCollapse(dimensionCardKey, searchResults)

    return (
        <div
            className={cx(classes.container, {
                [classes.isDisabled]: isDisabledByFilter,
            })}
            data-test="dimension-card"
        >
            <DimensionCardHeader
                selectedCount={selectedCount}
                isCollapsed={isCollapsed}
                onToggle={handleToggle}
                isDisabled={isDisabledByFilter}
            >
                {title}
            </DimensionCardHeader>

            <div
                className={cx(classes.content, {
                    [classes.collapsed]: isCollapsed,
                    [classes.withSubSections]: withSubSections,
                })}
                data-test="dimension-card-content"
            >
                {children}
            </div>
        </div>
    )
}

import { useAppDispatch, useAppSelector } from '@hooks'
import {
    isDimensionSubsectionCollapsed,
    removeDimensionSubsectionCollapsedState,
    toggleDimensionSubsectionIsCollapsed,
} from '@store/dimensions-selection-slice'
import cx from 'classnames'
import { type FC, useCallback, useEffect, type ReactNode } from 'react'
import { CollapseIcon } from './collapse-icon'
import classes from './styles/dimension-card-subsection.module.css'

type DimensionsCardSubsectionProps = {
    dimensionSubsectionKey: string
    title: string
    children: ReactNode
    selectedCount?: number
    isDisabled?: boolean
}

export const DimensionsCardSubsection: FC<DimensionsCardSubsectionProps> = ({
    dimensionSubsectionKey,
    title,
    children,
    selectedCount = 0,
    isDisabled = false,
}) => {
    const dispatch = useAppDispatch()
    const isCollapsed = useAppSelector((state) =>
        isDimensionSubsectionCollapsed(state, dimensionSubsectionKey)
    )

    const handleToggle = useCallback(() => {
        dispatch(toggleDimensionSubsectionIsCollapsed(dimensionSubsectionKey))
    }, [dispatch, dimensionSubsectionKey])

    useEffect(
        () => () => {
            dispatch(
                removeDimensionSubsectionCollapsedState(dimensionSubsectionKey)
            )
        },
        [dispatch, dimensionSubsectionKey]
    )

    return (
        <div
            className={classes.container}
            data-test="dimension-card-subsection"
        >
            <button
                type="button"
                className={cx(classes.header, {
                    [classes.collapsed]: isCollapsed,
                    [classes.disabled]: isDisabled,
                })}
                onClick={handleToggle}
                aria-expanded={!isCollapsed}
                data-test="dimension-card-subsection-header"
            >
                {<CollapseIcon isCollapsed={isCollapsed} />}
                <div
                    className={cx(classes.title, {
                        [classes.withSelection]: selectedCount > 0,
                    })}
                    data-test="dimension-card-subsection-title"
                >
                    {title}
                </div>
                {selectedCount > 0 && (
                    <div
                        className={classes.count}
                        data-test="dimension-card-subsection-count"
                    >
                        {selectedCount}
                    </div>
                )}
            </button>
            <div
                className={cx(classes.content, {
                    [classes.collapsed]: isCollapsed,
                })}
                data-test="dimension-card-subsection-content"
            >
                {children}
            </div>
        </div>
    )
}

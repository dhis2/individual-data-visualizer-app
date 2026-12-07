import { DimensionTypeIcon } from '@components/shared/dimension-type-icon'
import cx from 'classnames'
import type React from 'react'
import type { LayoutDimension } from './chip'
import { GroupingIcon } from './grouping-icon'
import classes from './styles/chip-base.module.css'

// Presentational component used by dnd - do not add redux or dnd functionality

export interface ChipBaseProps {
    dimensionType: LayoutDimension['dimensionType']
    dimensionName: string
    itemsText: string
    suffix?: string
    isGrouped?: boolean
    isEmpty?: boolean
    isDragging?: boolean
    onClick?: () => void
}

export const ChipBase: React.FC<ChipBaseProps> = ({
    dimensionType,
    dimensionName,
    itemsText,
    suffix,
    isGrouped,
    isEmpty,
    isDragging,
    onClick,
}) => {
    const className = cx(classes.chipBase, {
        [classes.empty]: isEmpty,
        [classes.dragging]: isDragging,
        [classes.static]: !onClick,
    })
    const content = (
        <>
            {dimensionType && (
                <div className={classes.leftIcon}>
                    <DimensionTypeIcon dimensionType={dimensionType} />
                </div>
            )}
            <span className={classes.label}>
                <span className={classes.primary}>{dimensionName}</span>
                {suffix && (
                    <span
                        className={classes.secondary}
                        data-test="chip-suffix"
                    >{`· ${suffix}`}</span>
                )}
            </span>
            <span className={classes.items} data-test="chip-items">
                {itemsText}
            </span>
            {isGrouped && (
                <span
                    className={classes.groupingIcon}
                    data-test="chip-grouping"
                >
                    <GroupingIcon />
                </span>
            )}
        </>
    )

    return onClick ? (
        <button type="button" className={className} onClick={onClick}>
            {content}
        </button>
    ) : (
        <div className={className}>{content}</div>
    )
}

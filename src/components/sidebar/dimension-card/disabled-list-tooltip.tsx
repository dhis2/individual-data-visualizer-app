import { Tooltip } from '@dhis2/ui'
import { useState, type FC, type ReactNode } from 'react'
import classes from './styles/disabled-list-tooltip.module.css'

type DisabledListTooltipProps = {
    message: string
    children: ReactNode
}

const findItem = (target: EventTarget) =>
    (target as Element).closest<HTMLElement>(
        '[data-test="dimension-list-item"]'
    )

/* One tooltip for the whole list, placed at the hovered item: a list can be
 * longer than the sidebar, so its own top is often out of view. */
export const DisabledListTooltip: FC<DisabledListTooltipProps> = ({
    message,
    children,
}) => {
    const [activeItem, setActiveItem] = useState<HTMLElement | null>(null)

    return (
        <Tooltip content={message} dataTest="dimension-list-disabled-tooltip">
            {({ ref, onMouseOver, onMouseOut, onFocus, onBlur }) => {
                if (activeItem) {
                    ref.current = activeItem
                }
                return (
                    <div
                        className={classes.container}
                        onMouseOver={(event) => {
                            const item = findItem(event.target)
                            if (item) {
                                setActiveItem(item)
                                onMouseOver(event)
                            } else {
                                onMouseOut(event)
                            }
                        }}
                        onMouseOut={onMouseOut}
                        onFocus={(event) => {
                            const item = findItem(event.target)
                            if (item) {
                                setActiveItem(item)
                                onFocus(event)
                            } else {
                                onBlur(event)
                            }
                        }}
                        onBlur={onBlur}
                    >
                        {children}
                    </div>
                )
            }}
        </Tooltip>
    )
}

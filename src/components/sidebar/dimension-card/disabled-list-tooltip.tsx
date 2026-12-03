import { Tooltip } from '@dhis2/ui'
import { useState, type FC, type MouseEvent, type ReactNode } from 'react'
import classes from './styles/disabled-list-tooltip.module.css'

type DisabledListTooltipProps = {
    message: string
    children: ReactNode
}

/* One tooltip for the whole list, placed at the hovered item: a list can be
 * longer than the sidebar, so its own top is often out of view. */
export const DisabledListTooltip: FC<DisabledListTooltipProps> = ({
    message,
    children,
}) => {
    /* The tooltip only moves to another item when it renders again */
    const [, setHoveredItem] = useState<HTMLElement | null>(null)

    return (
        <Tooltip content={message} dataTest="dimension-list-disabled-tooltip">
            {({ ref, onMouseOver, onMouseOut }) => (
                <div
                    className={classes.container}
                    onMouseOver={(event: MouseEvent<HTMLElement>) => {
                        const item = (
                            event.target as Element
                        ).closest<HTMLElement>(
                            '[data-test="dimension-list-item"]'
                        )
                        if (!item) {
                            onMouseOut(event)
                            return
                        }
                        ref.current = item
                        setHoveredItem(item)
                        onMouseOver(event)
                    }}
                    onMouseOut={onMouseOut}
                >
                    {children}
                </div>
            )}
        </Tooltip>
    )
}

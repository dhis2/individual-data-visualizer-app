import i18n from '@dhis2/d2-i18n'
import { Tooltip } from '@dhis2/ui'
import type { ComponentProps, FC, ReactNode } from 'react'

type LegacySaveTooltipProps = {
    children: ReactNode
    className?: string
    placement: ComponentProps<typeof Tooltip>['placement']
}

export const LegacySaveTooltip: FC<LegacySaveTooltipProps> = ({
    children,
    className,
    placement,
}) => (
    <Tooltip
        placement={placement}
        content={i18n.t(
            "Can't save over a visualization from an older app. Save a copy with File › Save as…"
        )}
    >
        {({ onMouseOver, onMouseOut, onFocus, onBlur, ref }) => (
            <span
                className={className}
                onMouseOver={onMouseOver}
                onMouseOut={onMouseOut}
                onFocus={onFocus}
                onBlur={onBlur}
                ref={ref}
                data-test="legacy-save-tooltip-anchor"
            >
                {children}
            </span>
        )}
    </Tooltip>
)

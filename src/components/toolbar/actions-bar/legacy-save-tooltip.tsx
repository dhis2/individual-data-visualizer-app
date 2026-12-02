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
            "This visualization was made in an older app and can't be saved here. Use Save as… in the File menu to save a copy."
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

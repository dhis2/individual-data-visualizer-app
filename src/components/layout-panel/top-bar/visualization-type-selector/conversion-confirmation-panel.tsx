import i18n from '@dhis2/d2-i18n'
import { Button, ButtonStrip } from '@dhis2/ui'
import { useEffect, useId, useRef } from 'react'
import type { FC, KeyboardEvent } from 'react'
import { conversionCopy } from './conversion-copy'
import { ConversionSummary } from './conversion-summary'
import classes from './styles/conversion-confirmation-panel.module.css'
import type {
    ConfirmableVisType,
    ConversionChanges,
} from './use-vis-type-conversion'

type ConversionConfirmationPanelProps = ConversionChanges & {
    targetVisType: ConfirmableVisType
    onConfirm: () => void
    onCancel: () => void
}

export const ConversionConfirmationPanel: FC<
    ConversionConfirmationPanelProps
> = ({
    targetVisType,
    discardedDimensions,
    defaultedDimensions,
    onConfirm,
    onCancel,
}) => {
    const titleId = useId()
    const panelRef = useRef<HTMLDivElement>(null)

    /* The tile that opened the panel is gone by now, so focus would fall back
     * to the document. */
    useEffect(() => {
        panelRef.current?.focus()
    }, [])

    const cancelOnEscape = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
            event.stopPropagation()
            onCancel()
        }
    }

    return (
        <div
            ref={panelRef}
            className={classes.panel}
            role="group"
            aria-labelledby={titleId}
            tabIndex={-1}
            onKeyDown={cancelOnEscape}
            data-test="conversion-confirmation-panel"
        >
            <h3 id={titleId} className={classes.title}>
                {conversionCopy[targetVisType].getTitle()}
            </h3>
            <ConversionSummary
                targetVisType={targetVisType}
                discardedDimensions={discardedDimensions}
                defaultedDimensions={defaultedDimensions}
            />
            <ButtonStrip end>
                <Button type="button" small secondary onClick={onCancel}>
                    {i18n.t('Cancel')}
                </Button>
                <Button type="button" small primary onClick={onConfirm}>
                    {i18n.t('Convert')}
                </Button>
            </ButtonStrip>
        </div>
    )
}

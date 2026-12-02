import i18n from '@dhis2/d2-i18n'
import { Button, IconSave16 } from '@dhis2/ui'
import { useAppSelector } from '@hooks'
import { isCurrentVisualizationPersisted } from '@modules/visualization/guards'
import { getCurrentVis } from '@store/current-vis-slice'
import { type FC } from 'react'
import { LegacySaveTooltip } from './legacy-save-tooltip'
import classes from './styles/button.module.css'
import { useToolbarActions } from './use-toolbar-actions'

type SaveButtonProps = {
    onClick: () => void
}

export const SaveButton: FC<SaveButtonProps> = ({ onClick }) => {
    const currentVis = useAppSelector(getCurrentVis)

    const { isSaveEnabled, isSaveBlockedByLegacy } = useToolbarActions()

    const button = (
        <Button
            icon={<IconSave16 color="#6C7787 " />}
            onClick={onClick}
            dataTest="save-button"
            className={classes.button}
            small
            disabled={!isSaveEnabled}
        >
            <span className={classes.label}>
                {isCurrentVisualizationPersisted(currentVis)
                    ? i18n.t('Save')
                    : i18n.t('Save…')}
            </span>
        </Button>
    )

    return isSaveBlockedByLegacy ? (
        <LegacySaveTooltip className={classes.tooltipAnchor} placement="bottom">
            {button}
        </LegacySaveTooltip>
    ) : (
        button
    )
}

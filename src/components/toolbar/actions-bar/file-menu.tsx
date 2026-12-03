import {
    HoverMenuListItem,
    HoverMenuList,
    HoverMenuDropdown,
} from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import {
    IconAdd24,
    IconDelete24,
    IconEdit24,
    IconFolderOpen24,
    IconLink24,
    IconSave24,
    IconShare24,
    IconTranslate24,
    MenuDivider,
    colors,
} from '@dhis2/ui'
import { useAppSelector } from '@hooks'
import {
    isCurrentVisualizationPersisted,
    isSavedVisualization,
} from '@modules/visualization/guards'
import { getCurrentVis } from '@store/current-vis-slice'
import { getSavedVis } from '@store/saved-vis-slice'
import { useMemo, type FC } from 'react'
import { LegacySaveTooltip } from './legacy-save-tooltip'
import classes from './styles/actions-bar.module.css'
import { useToolbarActions } from './use-toolbar-actions'

const iconActiveColor = colors.grey700
const iconInactiveColor = colors.grey500

type FileMenuProps = {
    onMenuItemClick: (dialogName: string) => void
    onSaveOrSaveAs: () => void
}

export const FileMenu: FC<FileMenuProps> = ({
    onMenuItemClick,
    onSaveOrSaveAs,
}) => {
    const currentVis = useAppSelector(getCurrentVis)
    const savedVis = useAppSelector(getSavedVis)

    const { isSaveEnabled, isSaveBlockedByLegacy, isSaveAsEnabled, onNew } =
        useToolbarActions()

    const saveLabel = isCurrentVisualizationPersisted(currentVis)
        ? i18n.t('Save')
        : i18n.t('Save…')

    const hasVisualizationDeleteAccess: boolean = useMemo(
        () =>
            isSavedVisualization(savedVis) && Boolean(savedVis.access?.delete),
        [savedVis]
    )

    const hasVisualizationManageAccess: boolean = useMemo(
        () =>
            isSavedVisualization(savedVis) && Boolean(savedVis.access?.manage),
        [savedVis]
    )

    const hasVisualizationUpdateAccess: boolean = useMemo(
        () =>
            isSavedVisualization(savedVis) && Boolean(savedVis.access?.update),
        [savedVis]
    )

    return (
        <HoverMenuDropdown
            label={i18n.t('File')}
            className={classes.menuDropdown}
        >
            <HoverMenuList dataTest="file-menu-container">
                <HoverMenuListItem
                    label={i18n.t('New')}
                    icon={<IconAdd24 color={iconActiveColor} />}
                    onClick={onNew}
                    dataTest="file-menu-new"
                />
                <MenuDivider dense />
                <HoverMenuListItem
                    label={i18n.t('Open…')}
                    icon={<IconFolderOpen24 color={iconActiveColor} />}
                    onClick={() => onMenuItemClick('open')}
                    dataTest="file-menu-open"
                />
                <HoverMenuListItem
                    label={
                        isSaveBlockedByLegacy ? (
                            <LegacySaveTooltip
                                className={classes.menuItemTooltipAnchor}
                                placement="right"
                            >
                                {saveLabel}
                            </LegacySaveTooltip>
                        ) : (
                            saveLabel
                        )
                    }
                    icon={
                        <IconSave24
                            color={
                                isSaveEnabled
                                    ? iconActiveColor
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!isSaveEnabled}
                    onClick={onSaveOrSaveAs}
                    dataTest="file-menu-save"
                />
                <HoverMenuListItem
                    label={i18n.t('Save as…')}
                    icon={
                        <IconSave24
                            color={
                                isSaveAsEnabled
                                    ? iconActiveColor
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!isSaveAsEnabled}
                    onClick={() => onMenuItemClick('saveas')}
                    dataTest="file-menu-saveas"
                />
                <HoverMenuListItem
                    label={i18n.t('Rename…')}
                    icon={
                        <IconEdit24
                            color={
                                hasVisualizationUpdateAccess
                                    ? iconActiveColor
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!hasVisualizationUpdateAccess}
                    onClick={() => onMenuItemClick('rename')}
                    dataTest="file-menu-rename"
                />
                <HoverMenuListItem
                    label={i18n.t('Translate…')}
                    icon={
                        <IconTranslate24
                            color={
                                hasVisualizationUpdateAccess
                                    ? iconActiveColor
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!hasVisualizationUpdateAccess}
                    onClick={() => onMenuItemClick('translate')}
                    dataTest="file-menu-translate"
                />
                <MenuDivider dense />
                <HoverMenuListItem
                    label={i18n.t('Share…')}
                    icon={
                        <IconShare24
                            color={
                                hasVisualizationManageAccess
                                    ? iconActiveColor
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!hasVisualizationManageAccess}
                    onClick={() => onMenuItemClick('sharing')}
                    dataTest="file-menu-sharing"
                />
                <HoverMenuListItem
                    label={i18n.t('Get link…')}
                    icon={
                        <IconLink24
                            color={
                                isCurrentVisualizationPersisted(currentVis)
                                    ? iconActiveColor
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!isCurrentVisualizationPersisted(currentVis)}
                    onClick={() => onMenuItemClick('getlink')}
                    dataTest="file-menu-getlink"
                />
                <MenuDivider dense />
                <HoverMenuListItem
                    label={i18n.t('Delete')}
                    destructive
                    icon={
                        <IconDelete24
                            color={
                                hasVisualizationDeleteAccess
                                    ? colors.red700
                                    : iconInactiveColor
                            }
                        />
                    }
                    disabled={!hasVisualizationDeleteAccess}
                    onClick={() => onMenuItemClick('delete')}
                    dataTest="file-menu-delete"
                />
            </HoverMenuList>
        </HoverMenuDropdown>
    )
}

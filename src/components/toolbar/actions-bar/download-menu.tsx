import { DownloadMenu as BaseDownloadMenu } from '@components/download-menu/download-menu'
import { useDownload } from '@components/download-menu/use-download'
import { HoverMenuDropdown } from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import { CircularLoader } from '@dhis2/ui'
import cx from 'classnames'
import type { FC } from 'react'
import classes from './styles/actions-bar.module.css'

export const DownloadMenu: FC = () => {
    const { isDownloadDisabled, isDownloading, download } = useDownload()

    return (
        <HoverMenuDropdown
            label={
                <span className={classes.downloadLabel}>
                    {i18n.t('Download')}
                    {isDownloading && (
                        <CircularLoader
                            extrasmall
                            aria-label={i18n.t('Downloading file')}
                        />
                    )}
                </span>
            }
            disabled={isDownloadDisabled}
            className={cx(
                classes.menuDropdown,
                { [classes.downloading]: isDownloading },
                'push-analytics-download-dropdown-menu-button'
            )}
        >
            <BaseDownloadMenu download={download} hoverable />
        </HoverMenuDropdown>
    )
}

import i18n from '@dhis2/d2-i18n'
import { CircularLoader, DropdownButton } from '@dhis2/ui'
import { useState, useCallback, type FC } from 'react'
import { DownloadMenu } from './download-menu'
import classes from './styles/modal-download-dropdown.module.css'
import type { DownloadFn } from './types'
import { useDownload } from './use-download'

type ModalDownloadDropdownProps = {
    relativePeriodDate: string
}

export const ModalDownloadDropdown: FC<ModalDownloadDropdownProps> = ({
    relativePeriodDate,
}) => {
    const { isDownloadDisabled, isDownloading, download } =
        useDownload(relativePeriodDate)
    const [isOpen, setIsOpen] = useState(false)
    const toggleOpen = useCallback(() => {
        setIsOpen((currentIsOpen) => !currentIsOpen)
    }, [])
    const downloadAndClose: DownloadFn = useCallback(
        (args) => {
            setIsOpen(false)
            download(args)
        },
        [download]
    )

    return (
        <div className={classes.container}>
            <DropdownButton
                component={<DownloadMenu download={downloadAndClose} />}
                disabled={isDownloadDisabled}
                onClick={toggleOpen}
                open={isOpen}
                secondary
                small
            >
                <span className={classes.label}>
                    {i18n.t('Download data from this date')}
                    {isDownloading && (
                        <CircularLoader
                            extrasmall
                            aria-label={i18n.t('Downloading file')}
                        />
                    )}
                </span>
            </DropdownButton>
        </div>
    )
}

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import { ModalDownloadDropdown } from '../modal-download-dropdown'
import { useDownload } from '../use-download'

vi.mock('@dhis2/app-runtime', () => ({
    useConfig: () => ({ serverVersion: { minor: 42 } }),
}))

vi.mock('../use-download', () => ({ useDownload: vi.fn() }))

const renderDropdown = (isDownloading = false) => {
    const download = vi.fn()
    vi.mocked(useDownload).mockReturnValue({
        isDownloadDisabled: isDownloading,
        isDownloading,
        download,
    })
    render(<ModalDownloadDropdown relativePeriodDate="2026-11-30" />)
    return { download }
}

describe('ModalDownloadDropdown', () => {
    it('closes the menu when a download starts', async () => {
        const { download } = renderDropdown()

        await userEvent.click(
            screen.getByRole('button', { name: /Download data from this date/ })
        )
        await userEvent.click(screen.getByText('HTML+CSS (.html+css)'))

        expect(download).toHaveBeenCalledWith({
            type: 'table',
            format: 'html+css',
        })
        expect(
            screen.queryByText('HTML+CSS (.html+css)')
        ).not.toBeInTheDocument()
    })

    it('shows a loader in the disabled button while a file downloads', () => {
        renderDropdown(true)

        expect(
            screen.getByRole('button', { name: /Download data from this date/ })
        ).toBeDisabled()
        expect(
            screen.getByRole('progressbar', { name: 'Downloading file' })
        ).toBeInTheDocument()
    })
})

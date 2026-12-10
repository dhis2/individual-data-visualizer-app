import { useDownload } from '@components/download-menu/use-download'
import { HoverMenuBar } from '@dhis2/analytics'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { DownloadMenu } from '../download-menu'

vi.mock('@components/download-menu/use-download', () => ({
    useDownload: vi.fn(),
}))

const renderDownloadMenu = (isDownloading: boolean) => {
    vi.mocked(useDownload).mockReturnValue({
        isDownloadDisabled: isDownloading,
        isDownloading,
        download: vi.fn(),
    })
    render(
        <HoverMenuBar>
            <DownloadMenu />
        </HoverMenuBar>
    )
}

describe('DownloadMenu', () => {
    it('shows a loader on a disabled button while a file downloads', () => {
        renderDownloadMenu(true)

        const button = screen.getByRole('button', { name: 'Downloading…' })
        expect(button).toBeDisabled()
        expect(screen.getByRole('progressbar')).toBeInTheDocument()
    })

    it('shows the Download button when no file downloads', () => {
        renderDownloadMenu(false)

        expect(screen.getByRole('button', { name: 'Download' })).toBeEnabled()
        expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    })
})

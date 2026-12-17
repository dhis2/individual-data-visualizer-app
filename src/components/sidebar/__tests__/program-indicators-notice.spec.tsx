import { ProgramIndicatorsNotice } from '@components/sidebar/program-indicators-notice'
import { useAppSelector } from '@hooks'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'

vi.mock('@hooks', () => ({
    useAppSelector: vi.fn(),
}))

describe('ProgramIndicatorsNotice', () => {
    it('renders nothing in a line list', () => {
        vi.mocked(useAppSelector).mockReturnValue('LINE_LIST')

        const { container } = render(<ProgramIndicatorsNotice />)

        expect(container.firstChild).toBeNull()
    })

    it('explains that program indicators only work in line lists in a pivot table', () => {
        vi.mocked(useAppSelector).mockReturnValue('PIVOT_TABLE')

        render(<ProgramIndicatorsNotice />)

        expect(
            screen.getByText(
                'Program indicators can only be used in line lists.'
            )
        ).toBeInTheDocument()
    })
})

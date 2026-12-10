import { render, screen } from '@testing-library/react'
import type { DataSourceProgramWithoutRegistration } from '@types'
import { describe, it, expect, vi } from 'vitest'
import { CardsProgramWithoutRegistration } from '../cards-program-without-registration'

const mockUseIsProgramWithProgramIndicators = vi.fn<
    (programId: string) => boolean
>(() => true)

vi.mock('@hooks', () => ({
    useIsProgramWithProgramIndicators: (programId: string) =>
        mockUseIsProgramWithProgramIndicators(programId),
}))

vi.mock('../card-event', () => ({
    CardEvent: () => <div data-test="card">Event data</div>,
}))

vi.mock('../card-program-indicators', () => ({
    CardProgramIndicators: () => <div data-test="card">Program indicators</div>,
}))

const program = { id: 'prog1' } as DataSourceProgramWithoutRegistration

describe('CardsProgramWithoutRegistration', () => {
    it('renders the event card and the program indicators card', () => {
        render(<CardsProgramWithoutRegistration program={program} />)

        expect(
            screen.getAllByTestId('card').map((card) => card.textContent)
        ).toEqual(['Event data', 'Program indicators'])
    })

    it('leaves out the program indicators card when the program has none', () => {
        mockUseIsProgramWithProgramIndicators.mockReturnValueOnce(false)

        render(<CardsProgramWithoutRegistration program={program} />)

        expect(mockUseIsProgramWithProgramIndicators).toHaveBeenCalledWith(
            'prog1'
        )
        expect(screen.queryByText('Program indicators')).not.toBeInTheDocument()
    })
})

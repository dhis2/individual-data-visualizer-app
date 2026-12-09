import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import { render, screen } from '@testing-library/react'
import type { Program } from '@types'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CardProgramIndicators } from '../card-program-indicators'

const mockUseDimensionList = vi.fn()
const mockUseSelectedDimensionCount = vi.fn()
const mockUseProgramIndicatorsDisabledMessage = vi.fn()

vi.mock('@hooks', () => ({
    useCurrentUser: () => ({
        settings: { displayNameProperty: 'displayName' },
    }),
}))

vi.mock('@components/sidebar/use-dimension-list', () => ({
    useDimensionList: (...args: unknown[]) => mockUseDimensionList(...args),
}))

vi.mock('@components/sidebar/use-selected-dimension-count', () => ({
    useSelectedDimensionCount: (...args: unknown[]) =>
        mockUseSelectedDimensionCount(...args),
}))

vi.mock('@components/sidebar/use-program-indicators-disabled-message', () => ({
    useProgramIndicatorsDisabledMessage: () =>
        mockUseProgramIndicatorsDisabledMessage(),
}))

vi.mock('@components/sidebar/dimension-card', () => ({
    DimensionCard: ({
        title,
        children,
        dimensionCardKey,
    }: {
        title: string
        children: React.ReactNode
        dimensionCardKey: string
    }) => (
        <div data-test="dimension-card" data-card-key={dimensionCardKey}>
            <span data-test="card-title">{title}</span>
            {children}
        </div>
    ),
    DimensionList: ({ disabledMessage }: { disabledMessage?: string }) => (
        <div data-test="dimension-list">{disabledMessage}</div>
    ),
}))

const defaultListResult: UseDimensionListResult = {
    dimensions: [],
    isLoading: false,
    isFetchingMore: false,
    hasMore: false,
    hasNoData: false,
    loadMore: vi.fn(),
    isDisabledByFilter: false,
    resolvedSearchTerm: '',
}

const createProgram = (): Program =>
    ({
        id: 'prog1',
        name: 'Test Program',
        programType: 'WITH_REGISTRATION',
        programStages: [],
        trackedEntityType: { id: 'tet1', name: 'Person' },
    }) as Program

describe('CardProgramIndicators (enrollment)', () => {
    beforeEach(() => {
        mockUseDimensionList.mockReturnValue(defaultListResult)
        mockUseSelectedDimensionCount.mockReturnValue(0)
    })

    it('renders the card when the list is empty', () => {
        mockUseDimensionList.mockReturnValue({
            ...defaultListResult,
            dimensions: [],
        })

        render(<CardProgramIndicators program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toBeInTheDocument()
    })

    it('renders the card when dimensions exist', () => {
        mockUseDimensionList.mockReturnValue({
            ...defaultListResult,
            dimensions: [
                {
                    id: 'pi1',
                    dimensionId: 'pi1',
                    name: 'Indicator 1',
                    dimensionType: 'PROGRAM_INDICATOR',
                    valueType: 'NUMBER',
                },
            ],
        })

        render(<CardProgramIndicators program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toBeInTheDocument()
        expect(screen.getByTestId('card-title')).toHaveTextContent(
            'Program indicators'
        )
    })

    it('uses the correct dimension card key', () => {
        mockUseDimensionList.mockReturnValue({
            ...defaultListResult,
            dimensions: [
                {
                    id: 'pi1',
                    dimensionId: 'pi1',
                    name: 'Indicator 1',
                    dimensionType: 'PROGRAM_INDICATOR',
                    valueType: 'NUMBER',
                },
            ],
        })

        render(<CardProgramIndicators program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-card-key',
            'enrollment-program-indicators'
        )
    })

    it('disables the list with the message for the visualization type', () => {
        mockUseProgramIndicatorsDisabledMessage.mockReturnValue(
            'Program indicators cannot be used in a Pivot table.'
        )

        render(<CardProgramIndicators program={createProgram()} />)

        expect(screen.getByTestId('dimension-list')).toHaveTextContent(
            'Program indicators cannot be used in a Pivot table.'
        )
    })
})

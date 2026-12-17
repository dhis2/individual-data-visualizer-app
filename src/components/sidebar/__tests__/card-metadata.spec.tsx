import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CardMetadata } from '../card-metadata'

const mockUseDimensionListResult = vi.fn()
const mockUseSelectedDimensionCount = vi.fn()

vi.mock('@components/sidebar/use-dimension-list', () => ({
    useDimensionListResult: (...args: unknown[]) =>
        mockUseDimensionListResult(...args),
}))

vi.mock('@components/sidebar/use-selected-dimension-count', () => ({
    useSelectedDimensionCount: (...args: unknown[]) =>
        mockUseSelectedDimensionCount(...args),
}))

vi.mock('@components/sidebar/dimension-card', () => ({
    DimensionCard: ({
        title,
        children,
        dimensionCardKey,
        isDisabledByFilter,
        selectedCount,
    }: {
        title: string
        children: React.ReactNode
        dimensionCardKey: string
        isDisabledByFilter: boolean
        selectedCount: number
    }) => (
        <div
            data-test="dimension-card"
            data-card-key={dimensionCardKey}
            data-disabled={String(isDisabledByFilter)}
            data-count={selectedCount}
        >
            <span data-test="card-title">{title}</span>
            {children}
        </div>
    ),
    DimensionList: () => <div data-test="dimension-list" />,
}))

const defaultListResult: UseDimensionListResult = {
    dimensions: [],
    isLoading: false,
    isFetchingMore: false,
    hasMore: false,
    isEntireListEmpty: false,
    loadMore: vi.fn(),
    isDisabledByFilter: false,
    isSettled: true,
    resolvedSearchTerm: '',
    resolvedFilter: null,
    searchResults: 'pending',
}

describe('CardMetadata', () => {
    beforeEach(() => {
        mockUseDimensionListResult.mockReturnValue(defaultListResult)
        mockUseSelectedDimensionCount.mockReturnValue(0)
    })

    it('renders the card with correct title', () => {
        render(<CardMetadata />)

        expect(screen.getByTestId('card-title')).toHaveTextContent('Metadata')
    })

    it('uses the correct dimension card key', () => {
        render(<CardMetadata />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-card-key',
            'metadata'
        )
    })

    it('passes isDisabledByFilter from the list', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            isDisabledByFilter: true,
        })

        render(<CardMetadata />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-disabled',
            'true'
        )
    })

    it('passes selectedCount from useSelectedDimensionCount', () => {
        mockUseSelectedDimensionCount.mockReturnValue(2)

        render(<CardMetadata />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-count',
            '2'
        )
    })

    it('builds its list from the fixed dimensions', () => {
        render(<CardMetadata />)

        expect(mockUseDimensionListResult).toHaveBeenCalledWith(
            expect.objectContaining({
                fixedDimensions: expect.arrayContaining([
                    expect.objectContaining({
                        id: 'lastUpdated',
                        dimensionType: 'PERIOD',
                    }),
                    expect.objectContaining({
                        id: 'lastUpdatedBy',
                        dimensionType: 'USER',
                    }),
                    expect.objectContaining({
                        id: 'created',
                        dimensionType: 'PERIOD',
                    }),
                    expect.objectContaining({
                        id: 'createdBy',
                        dimensionType: 'USER',
                    }),
                    expect.objectContaining({
                        id: 'completed',
                        dimensionType: 'PERIOD',
                    }),
                ]),
            })
        )
    })

    it('provides 5 fixed dimensions', () => {
        render(<CardMetadata />)

        const call = mockUseDimensionListResult.mock.calls[0][0] as {
            fixedDimensions: unknown[]
        }
        expect(call.fixedDimensions).toHaveLength(5)
    })
})

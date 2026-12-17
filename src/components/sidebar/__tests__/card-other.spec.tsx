import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CardOther } from '../card-other'

const mockUseDimensionListResult = vi.fn()
const mockUseSelectedDimensionCount = vi.fn()

vi.mock('@hooks', () => ({
    useCurrentUser: () => ({
        settings: { displayNameProperty: 'displayName' },
    }),
}))

vi.mock('@components/sidebar/use-dimension-list', () => ({
    usePagedDimensions: () => ({}),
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

describe('CardOther', () => {
    beforeEach(() => {
        mockUseDimensionListResult.mockReturnValue(defaultListResult)
        mockUseSelectedDimensionCount.mockReturnValue(0)
    })

    it('renders the card while the list loads', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            isLoading: true,
        })

        render(<CardOther />)

        expect(screen.getByTestId('dimension-card')).toBeInTheDocument()
    })

    it('renders nothing when the whole list is empty', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            isEntireListEmpty: true,
        })

        const { container } = render(<CardOther />)

        expect(container.innerHTML).toBe('')
    })

    it('renders the card when a search finds nothing in a list with data', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            resolvedSearchTerm: 'no match',
        })

        render(<CardOther />)

        expect(screen.getByTestId('dimension-card')).toBeInTheDocument()
    })

    it('renders the card when dimensions exist', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            dimensions: [
                {
                    id: 'ougs1',
                    dimensionId: 'ougs1',
                    name: 'OU Group Set 1',
                    dimensionType: 'ORGANISATION_UNIT_GROUP_SET',
                    valueType: 'TEXT',
                },
            ],
        })

        render(<CardOther />)

        expect(screen.getByTestId('dimension-card')).toBeInTheDocument()
        expect(screen.getByTestId('card-title')).toHaveTextContent('Other')
    })

    it('uses the correct dimension card key', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            dimensions: [
                {
                    id: 'ougs1',
                    dimensionId: 'ougs1',
                    name: 'OU Group Set 1',
                    dimensionType: 'ORGANISATION_UNIT_GROUP_SET',
                    valueType: 'TEXT',
                },
            ],
        })

        render(<CardOther />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-card-key',
            'other'
        )
    })
})

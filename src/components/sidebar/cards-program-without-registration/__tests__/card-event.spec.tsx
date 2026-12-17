import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import { render, screen } from '@testing-library/react'
import type {
    DataSourceProgramWithoutRegistration,
    DimensionMetadataItem,
} from '@types'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CardEvent, getProgramStage } from '../card-event'

const mockUseDimensionListResult = vi.fn()
const mockUseSelectedDimensionCount = vi.fn()

vi.mock('@components/sidebar/use-dimension-list', () => ({
    usePagedDimensions: () => ({}),
    useDimensionListResult: (...args: unknown[]) =>
        mockUseDimensionListResult(...args),
}))

vi.mock('@components/sidebar/use-selected-dimension-count', () => ({
    useSelectedDimensionCount: (...args: unknown[]) =>
        mockUseSelectedDimensionCount(...args),
}))

vi.mock('@hooks', () => ({
    useCurrentUser: () => ({
        settings: { displayNameProperty: 'displayName' },
    }),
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
        <div data-test="dimension-card" data-card-key={dimensionCardKey}>
            <span data-test="card-title">{title}</span>
            <span data-test="card-disabled">{String(isDisabledByFilter)}</span>
            <span data-test="card-count">{selectedCount}</span>
            {children}
        </div>
    ),
    DimensionList: (props: { program: unknown; programStage: unknown }) => (
        <div
            data-test="dimension-list"
            data-has-program={String(!!props.program)}
            data-has-stage={String(!!props.programStage)}
        />
    ),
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

const createProgram = (
    overrides: Partial<DataSourceProgramWithoutRegistration> = {}
): DataSourceProgramWithoutRegistration =>
    ({
        id: 'prog1',
        name: 'Test Program',
        programType: 'WITHOUT_REGISTRATION',
        programStages: [
            {
                id: 'stage1',
                name: 'Stage 1',
                program: { id: 'prog1' },
            },
        ],
        ...overrides,
    }) as DataSourceProgramWithoutRegistration

describe('CardEvent (without registration)', () => {
    beforeEach(() => {
        mockUseDimensionListResult.mockReturnValue(defaultListResult)
        mockUseSelectedDimensionCount.mockReturnValue(0)
    })

    it('renders with default title when displayEventLabel is not set', () => {
        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('card-title')).toHaveTextContent('Event')
    })

    it('renders with custom displayEventLabel when set', () => {
        render(
            <CardEvent
                program={createProgram({
                    displayEventLabel: 'Custom Event',
                })}
            />
        )

        expect(screen.getByTestId('card-title')).toHaveTextContent(
            'Custom Event'
        )
    })

    it('uses the correct dimension card key', () => {
        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-card-key',
            'event-without-registration'
        )
    })

    it('passes program and programStage to DimensionList', () => {
        render(<CardEvent program={createProgram()} />)

        const list = screen.getByTestId('dimension-list')
        expect(list).toHaveAttribute('data-has-program', 'true')
        expect(list).toHaveAttribute('data-has-stage', 'true')
    })

    it('passes isDisabledByFilter from the list', () => {
        mockUseDimensionListResult.mockReturnValue({
            ...defaultListResult,
            isDisabledByFilter: true,
        })

        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('card-disabled')).toHaveTextContent('true')
    })

    it('passes selectedCount from useSelectedDimensionCount', () => {
        mockUseSelectedDimensionCount.mockReturnValue(5)

        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('card-count')).toHaveTextContent('5')
    })

    it('counts the selected dimensions of its stage, categories and group sets included', () => {
        render(<CardEvent program={createProgram()} />)
        const isSelectedMatch = mockUseSelectedDimensionCount.mock
            .calls[0][0] as (item: DimensionMetadataItem) => boolean
        const createItem = (
            dimensionType: DimensionMetadataItem['dimensionType'],
            programStageId: string
        ): DimensionMetadataItem => ({
            id: `${programStageId}.dim1`,
            dimensionId: 'dim1',
            name: 'Dimension',
            dimensionType,
            programStageId,
        })

        expect(isSelectedMatch(createItem('DATA_ELEMENT', 'stage1'))).toBe(true)
        expect(isSelectedMatch(createItem('CATEGORY', 'stage1'))).toBe(true)
        expect(
            isSelectedMatch(createItem('CATEGORY_OPTION_GROUP_SET', 'stage1'))
        ).toBe(true)
        expect(isSelectedMatch(createItem('PROGRAM_INDICATOR', 'stage1'))).toBe(
            false
        )
        expect(isSelectedMatch(createItem('CATEGORY', 'other-stage'))).toBe(
            false
        )
    })

    it('throws when program has no stages', () => {
        const program = createProgram({
            programStages: [],
        })

        expect(() => getProgramStage(program)).toThrow(
            'No programStage found for program "prog1"'
        )
    })

    it('throws when programStages is undefined', () => {
        const program = createProgram({
            programStages: undefined as unknown as [],
        })

        expect(() => getProgramStage(program)).toThrow()
    })
})

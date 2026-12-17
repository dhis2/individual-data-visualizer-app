import type { SearchResults } from '@components/sidebar/use-dimension-list/search-results'
import { render, screen } from '@testing-library/react'
import type {
    DataSourceProgramWithRegistration,
    DimensionMetadataItem,
} from '@types'
import { useEffect } from 'react'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { CardEvent } from '../card-event'

const mockUseAppSelector = vi.fn()
const mockUseDimensionListResult = vi.fn()
const mockUseSelectedDimensionCount = vi.fn()
const mockComputeIsDisabledByFilter = vi.fn()
let mockStageSearchResults: Record<string, SearchResults> = {}

vi.mock('@hooks', () => ({
    useAppSelector: (...args: unknown[]) => mockUseAppSelector(...args),
    useCurrentUser: () => ({
        settings: { displayNameProperty: 'displayName' },
    }),
}))

vi.mock('@store/dimensions-selection-slice', () => ({
    getFilter: vi.fn(),
}))

vi.mock('@components/sidebar/use-dimension-list', () => ({
    usePagedDimensions: () => ({}),
    useDimensionListResult: (...args: unknown[]) =>
        mockUseDimensionListResult(...args),
    computeIsDisabledByFilter: (...args: unknown[]) =>
        mockComputeIsDisabledByFilter(...args),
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
        withSubSections,
        isDisabledByFilter,
        selectedCount,
        searchResults,
    }: {
        title: string
        children: React.ReactNode
        dimensionCardKey: string
        withSubSections: boolean
        isDisabledByFilter: boolean
        selectedCount: number
        searchResults: SearchResults
    }) => (
        <div
            data-test="dimension-card"
            data-card-key={dimensionCardKey}
            data-with-subsections={String(withSubSections)}
            data-disabled={String(isDisabledByFilter)}
            data-count={selectedCount}
            data-search-results={searchResults}
        >
            <span data-test="card-title">{title}</span>
            {children}
        </div>
    ),
}))

vi.mock('../program-stage-subsection', () => ({
    ProgramStageSubsection: ({
        programStage,
        onSearchResults,
    }: {
        programStage: { id: string; name: string }
        onSearchResults: (stageId: string, results: SearchResults) => void
    }) => {
        const results = mockStageSearchResults[programStage.id]
        useEffect(() => {
            if (results) {
                onSearchResults(programStage.id, results)
            }
        }, [onSearchResults, programStage.id, results])
        return (
            <div data-test={`stage-subsection-${programStage.id}`}>
                {programStage.name}
            </div>
        )
    },
}))

const createProgram = (
    overrides: Partial<DataSourceProgramWithRegistration> = {}
): DataSourceProgramWithRegistration =>
    ({
        id: 'prog1',
        name: 'Test Program',
        programType: 'WITH_REGISTRATION',
        programStages: [
            { id: 'stageA', name: 'Stage A', program: { id: 'prog1' } },
            { id: 'stageB', name: 'Stage B', program: { id: 'prog1' } },
        ],
        trackedEntityType: { id: 'tet1', name: 'Person' },
        ...overrides,
    }) as DataSourceProgramWithRegistration

describe('CardEvent (with registration)', () => {
    beforeEach(() => {
        mockUseAppSelector.mockReturnValue(null)
        mockComputeIsDisabledByFilter.mockReturnValue(false)
        mockUseSelectedDimensionCount.mockReturnValue(0)
        mockStageSearchResults = {}
    })

    it.each<{
        stageA: SearchResults
        stageB?: SearchResults
        expected: SearchResults
    }>([
        { stageA: 'found', expected: 'pending' },
        { stageA: 'found', stageB: 'pending', expected: 'pending' },
        { stageA: 'notFound', stageB: 'found', expected: 'found' },
        { stageA: 'notFound', stageB: 'notFound', expected: 'notFound' },
    ])(
        'passes $expected search results when stage A has $stageA and stage B $stageB',
        ({ stageA, stageB, expected }) => {
            mockStageSearchResults = stageB ? { stageA, stageB } : { stageA }

            render(<CardEvent program={createProgram()} />)

            expect(screen.getByTestId('dimension-card')).toHaveAttribute(
                'data-search-results',
                expected
            )
        }
    )

    it('renders with default title when displayEventLabel is not set', () => {
        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('card-title')).toHaveTextContent('Event data')
    })

    it('renders with custom displayEventLabel', () => {
        render(
            <CardEvent
                program={createProgram({
                    displayEventLabel: 'Custom Events',
                })}
            />
        )

        expect(screen.getByTestId('card-title')).toHaveTextContent(
            'Custom Events'
        )
    })

    it('uses the correct dimension card key', () => {
        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-card-key',
            'event-with-registration'
        )
    })

    it('renders with withSubSections=true', () => {
        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-with-subsections',
            'true'
        )
    })

    it('renders a ProgramStageSubsection for each program stage', () => {
        render(<CardEvent program={createProgram()} />)

        expect(
            screen.getByTestId('stage-subsection-stageA')
        ).toBeInTheDocument()
        expect(
            screen.getByTestId('stage-subsection-stageB')
        ).toBeInTheDocument()
    })

    it('passes isDisabledByFilter from computeIsDisabledByFilter', () => {
        mockComputeIsDisabledByFilter.mockReturnValue(true)

        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-disabled',
            'true'
        )
    })

    it('passes selectedCount from useSelectedDimensionCount', () => {
        mockUseSelectedDimensionCount.mockReturnValue(7)

        render(<CardEvent program={createProgram()} />)

        expect(screen.getByTestId('dimension-card')).toHaveAttribute(
            'data-count',
            '7'
        )
    })

    it('counts the selected dimensions of its stages, categories and group sets included', () => {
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

        expect(isSelectedMatch(createItem('DATA_ELEMENT', 'stageA'))).toBe(true)
        expect(isSelectedMatch(createItem('CATEGORY', 'stageB'))).toBe(true)
        expect(
            isSelectedMatch(createItem('CATEGORY_OPTION_GROUP_SET', 'stageA'))
        ).toBe(true)
        expect(isSelectedMatch(createItem('PROGRAM_INDICATOR', 'stageA'))).toBe(
            false
        )
        expect(isSelectedMatch(createItem('CATEGORY', 'other-stage'))).toBe(
            false
        )
    })

    it('renders correctly with a single stage', () => {
        const program = createProgram({
            programStages: [
                { id: 'only', name: 'Only Stage', program: { id: 'prog1' } },
            ] as DataSourceProgramWithRegistration['programStages'],
        })

        render(<CardEvent program={program} />)

        expect(screen.getByTestId('stage-subsection-only')).toBeInTheDocument()
        expect(screen.getAllByTestId(/^stage-subsection-/)).toHaveLength(1)
    })
})

import { STAGE_DIMENSION_TYPES } from '@constants/dimensions'
import type { DimensionMetadataItem, DimensionType } from '@types'
import { describe, it, expect } from 'vitest'
import {
    computeIsDisabledByFilter,
    filterDimensions,
    isFetchEnabledByFilter,
} from '../filter-helpers'

describe('isFetchEnabledByFilter', () => {
    it('fetches without a filter', () => {
        expect(isFetchEnabledByFilter(['DATA_ELEMENT'], null)).toBe(true)
    })

    it.each(['DATA_ELEMENT', 'CATEGORY', 'CATEGORY_OPTION_GROUP_SET'] as const)(
        'fetches when the filter is %s, one of the list types',
        (filter) => {
            expect(isFetchEnabledByFilter(STAGE_DIMENSION_TYPES, filter)).toBe(
                true
            )
        }
    )

    it('does not fetch when the filter is not one of the list types', () => {
        expect(
            isFetchEnabledByFilter(STAGE_DIMENSION_TYPES, 'PROGRAM_INDICATOR')
        ).toBe(false)
    })

    it('does not fetch for a filter when the list has no types', () => {
        expect(isFetchEnabledByFilter(undefined, 'PROGRAM_INDICATOR')).toBe(
            false
        )
    })
})

describe('filterDimensions', () => {
    const createDimension = (
        overrides?: Partial<DimensionMetadataItem>
    ): DimensionMetadataItem => ({
        id: 'test-id',
        dimensionId: 'test-id',
        name: 'Test Dimension',
        dimensionType: 'DATA_ELEMENT',
        dimensionItemType: 'DATA_ELEMENT',
        valueType: 'TEXT',
        ...overrides,
    })

    const dimensions = [
        createDimension({
            id: '1',
            name: 'Apple',
            dimensionType: 'DATA_ELEMENT',
        }),
        createDimension({
            id: '2',
            name: 'Banana',
            dimensionType: 'DATA_ELEMENT',
        }),
        createDimension({
            id: '3',
            name: 'Cherry',
            dimensionType: 'PROGRAM_INDICATOR',
        }),
        createDimension({
            id: '4',
            name: 'Apricot',
            dimensionType: 'PROGRAM_INDICATOR',
        }),
    ]

    it('returns all dimensions when no search term and no filter', () => {
        const result = filterDimensions(dimensions, '', null)
        expect(result).toEqual(dimensions)
    })

    it('filters by search term (case-insensitive)', () => {
        const result = filterDimensions(dimensions, 'ap', null)
        expect(result).toEqual([
            createDimension({
                id: '1',
                name: 'Apple',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: '4',
                name: 'Apricot',
                dimensionType: 'PROGRAM_INDICATOR',
            }),
        ])
    })

    it('filters by dimension type', () => {
        const result = filterDimensions(dimensions, '', 'DATA_ELEMENT')
        expect(result).toEqual([
            createDimension({
                id: '1',
                name: 'Apple',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: '2',
                name: 'Banana',
                dimensionType: 'DATA_ELEMENT',
            }),
        ])
    })

    it('filters by both search term and dimension type (AND logic)', () => {
        const result = filterDimensions(dimensions, 'a', 'DATA_ELEMENT')
        expect(result).toEqual([
            createDimension({
                id: '1',
                name: 'Apple',
                dimensionType: 'DATA_ELEMENT',
            }),
            createDimension({
                id: '2',
                name: 'Banana',
                dimensionType: 'DATA_ELEMENT',
            }),
        ])
    })

    it('returns empty array when no matches', () => {
        const result = filterDimensions(dimensions, 'xyz', 'DATA_ELEMENT')
        expect(result).toEqual([])
    })

    it('handles empty dimensions array', () => {
        const result = filterDimensions([], 'test', 'DATA_ELEMENT')
        expect(result).toEqual([])
    })

    it('returns empty array when filter matches no dimensions', () => {
        const result = filterDimensions(dimensions, '', 'STATUS')
        expect(result).toEqual([])
    })

    it('preserves order of filtered dimensions', () => {
        const result = filterDimensions(dimensions, '', 'DATA_ELEMENT')
        expect(result.map((d) => d.id)).toEqual(['1', '2'])
    })
})

describe('computeIsDisabledByFilter', () => {
    const dimensionTypes: DimensionType[] = [
        'DATA_ELEMENT',
        'ORGANISATION_UNIT',
    ]

    it('is enabled without a filter', () => {
        expect(computeIsDisabledByFilter(null, dimensionTypes)).toBe(false)
    })

    it('is enabled when the filter is one of the list types', () => {
        expect(
            computeIsDisabledByFilter('ORGANISATION_UNIT', dimensionTypes)
        ).toBe(false)
    })

    it('is disabled when the filter is not one of the list types', () => {
        expect(
            computeIsDisabledByFilter('PROGRAM_INDICATOR', dimensionTypes)
        ).toBe(true)
    })

    it('is disabled for any filter when the list has no types', () => {
        expect(computeIsDisabledByFilter('DATA_ELEMENT', [])).toBe(true)
    })
})

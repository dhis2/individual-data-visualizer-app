import { renderHook, act } from '@testing-library/react'
import type { DataSourceFilter, DimensionMetadataItem } from '@types'
import { describe, it, expect } from 'vitest'
import { useClientSideDimensions } from '../use-client-side-dimensions'

const createItems = (count: number): DimensionMetadataItem[] =>
    Array.from({ length: count }, (_, index) => {
        const number = String(index + 1).padStart(2, '0')
        return {
            id: `item-${number}`,
            dimensionId: `item-${number}`,
            name: `Item ${number}`,
            dimensionType:
                index % 2 === 0 ? 'DATA_ELEMENT' : 'PROGRAM_ATTRIBUTE',
        }
    })

const ITEMS = createItems(25)

const renderClientSideDimensions = (
    dimensions: DimensionMetadataItem[],
    searchTerm = '',
    filter: DataSourceFilter | null = null
) =>
    renderHook(
        (props) =>
            useClientSideDimensions(
                props.dimensions,
                props.searchTerm,
                props.filter
            ),
        { initialProps: { dimensions, searchTerm, filter } }
    )

const getNames = (dimensions: DimensionMetadataItem[]) =>
    dimensions.map(({ name }) => name)

describe('useClientSideDimensions', () => {
    it('shows the first 10 items and has more', () => {
        const { result } = renderClientSideDimensions(ITEMS)

        expect(result.current.dimensions).toEqual(ITEMS.slice(0, 10))
        expect(result.current.hasMore).toBe(true)
    })

    it('shows 10 more on each loadMore', () => {
        const { result } = renderClientSideDimensions(ITEMS)

        act(() => result.current.loadMore())
        expect(result.current.dimensions).toHaveLength(20)
        expect(result.current.hasMore).toBe(true)

        act(() => result.current.loadMore())
        expect(result.current.dimensions).toEqual(ITEMS)
        expect(result.current.hasMore).toBe(false)
    })

    it('searches the names', () => {
        const { result } = renderClientSideDimensions(ITEMS, 'item 1')

        expect(getNames(result.current.dimensions)).toEqual([
            'Item 10',
            'Item 11',
            'Item 12',
            'Item 13',
            'Item 14',
            'Item 15',
            'Item 16',
            'Item 17',
            'Item 18',
            'Item 19',
        ])
        expect(result.current.hasMore).toBe(false)
    })

    it('filters by dimension type', () => {
        const { result } = renderClientSideDimensions(
            ITEMS,
            '',
            'PROGRAM_ATTRIBUTE'
        )

        expect(
            result.current.dimensions.every(
                ({ dimensionType }) => dimensionType === 'PROGRAM_ATTRIBUTE'
            )
        ).toBe(true)
        expect(result.current.dimensions).toHaveLength(10)
        expect(result.current.hasMore).toBe(true)
    })

    it('goes back to the first 10 when the search term changes', () => {
        const { result, rerender } = renderClientSideDimensions(ITEMS)

        act(() => result.current.loadMore())
        act(() => result.current.loadMore())
        rerender({ dimensions: ITEMS, searchTerm: 'item', filter: null })

        expect(result.current.dimensions).toEqual(ITEMS.slice(0, 10))
        expect(result.current.hasMore).toBe(true)
    })

    it('goes back to the first 10 when the search term is cleared again', () => {
        const { result, rerender } = renderClientSideDimensions(ITEMS)

        act(() => result.current.loadMore())
        rerender({ dimensions: ITEMS, searchTerm: 'item', filter: null })
        rerender({ dimensions: ITEMS, searchTerm: '', filter: null })

        expect(result.current.dimensions).toEqual(ITEMS.slice(0, 10))
    })

    it('goes back to the first 10 when the filter changes', () => {
        const { result, rerender } = renderClientSideDimensions(ITEMS)

        act(() => result.current.loadMore())
        rerender({ dimensions: ITEMS, searchTerm: '', filter: 'DATA_ELEMENT' })

        expect(result.current.dimensions).toHaveLength(10)
        expect(result.current.hasMore).toBe(true)
    })

    it('has no more for an empty list', () => {
        const { result } = renderClientSideDimensions([])

        expect(result.current.dimensions).toEqual([])
        expect(result.current.hasMore).toBe(false)
    })
})

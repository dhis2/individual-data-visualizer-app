import { renderHook, act } from '@testing-library/react'
import type { DataSourceFilter } from '@types'
import { describe, it, expect } from 'vitest'
import { useClientSideShownCount } from '../use-client-side-shown-count'

type ShownCountProps = {
    searchTerm: string
    filter: DataSourceFilter | null
}

const renderShownCount = () =>
    renderHook(
        (props: ShownCountProps) =>
            useClientSideShownCount(props.searchTerm, props.filter),
        { initialProps: { searchTerm: '', filter: null } as ShownCountProps }
    )

describe('useClientSideShownCount', () => {
    it('shows 10 at first', () => {
        const { result } = renderShownCount()

        expect(result.current.shownCount).toBe(10)
    })

    it('shows 10 more on each loadMore', () => {
        const { result } = renderShownCount()

        act(() => result.current.loadMore())
        expect(result.current.shownCount).toBe(20)

        act(() => result.current.loadMore())
        expect(result.current.shownCount).toBe(30)
    })

    it('goes back to 10 when the search term changes', () => {
        const { result, rerender } = renderShownCount()

        act(() => result.current.loadMore())
        rerender({ searchTerm: 'item', filter: null })

        expect(result.current.shownCount).toBe(10)
    })

    it('goes back to 10 when the search term is cleared again', () => {
        const { result, rerender } = renderShownCount()

        rerender({ searchTerm: 'item', filter: null })
        act(() => result.current.loadMore())
        rerender({ searchTerm: '', filter: null })

        expect(result.current.shownCount).toBe(10)
    })

    it('goes back to 10 when the filter changes', () => {
        const { result, rerender } = renderShownCount()

        act(() => result.current.loadMore())
        rerender({ searchTerm: '', filter: 'DATA_ELEMENT' })

        expect(result.current.shownCount).toBe(10)
    })
})

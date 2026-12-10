import {
    AnimatedSwap,
    SWAP_EXIT_DURATION_MS,
} from '@components/shared/animated-swap'
import { act, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const renderView = (viewKey: string) => (
    <AnimatedSwap
        viewKey={viewKey}
        direction={viewKey === 'first' ? 'back' : 'forward'}
    >
        <p>{`${viewKey} view`}</p>
    </AnimatedSwap>
)

const isHiddenFromAssistiveTechnology = (text: string) =>
    screen.getByText(text).closest('[aria-hidden="true"]') !== null

describe('AnimatedSwap', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('shows only the current view when nothing has changed', () => {
        render(renderView('first'))

        expect(screen.getByText('first view')).toBeInTheDocument()
    })

    it('keeps the old view, hidden from assistive technology, while it leaves', () => {
        const { rerender } = render(renderView('first'))

        rerender(renderView('second'))

        expect(screen.getByText('second view')).toBeInTheDocument()
        expect(isHiddenFromAssistiveTechnology('first view')).toBe(true)
        expect(isHiddenFromAssistiveTechnology('second view')).toBe(false)
    })

    it('removes the old view once it has left', () => {
        const { rerender } = render(renderView('first'))
        rerender(renderView('second'))

        act(() => {
            vi.advanceTimersByTime(SWAP_EXIT_DURATION_MS)
        })

        expect(screen.queryByText('first view')).not.toBeInTheDocument()
        expect(screen.getByText('second view')).toBeInTheDocument()
    })

    it('shows a view again when swapping back before it has left', () => {
        const { rerender } = render(renderView('first'))
        rerender(renderView('second'))

        rerender(renderView('first'))

        expect(isHiddenFromAssistiveTechnology('first view')).toBe(false)
        act(() => {
            vi.advanceTimersByTime(SWAP_EXIT_DURATION_MS)
        })
        expect(screen.getByText('first view')).toBeInTheDocument()
        expect(screen.queryByText('second view')).not.toBeInTheDocument()
    })
})

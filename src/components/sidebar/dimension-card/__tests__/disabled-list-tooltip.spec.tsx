import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DisabledListTooltip } from '../disabled-list-tooltip'

const MESSAGE = 'Program indicators cannot be used in a Pivot table.'
const TOOLTIP_OPEN_DELAY = 200
const TOOLTIP_CLOSE_DELAY = 200

const renderList = () =>
    render(
        <DisabledListTooltip message={MESSAGE}>
            {(anchorProps) => (
                <ul {...anchorProps}>
                    <li data-test="dimension-list-item">First</li>
                    <li data-test="dimension-list-item">Second</li>
                    <li>
                        <button>Load more</button>
                    </li>
                </ul>
            )}
        </DisabledListTooltip>
    )

const hover = (element: HTMLElement) => {
    fireEvent.mouseOver(element)
    act(() => {
        vi.advanceTimersByTime(TOOLTIP_OPEN_DELAY)
    })
}

describe('DisabledListTooltip', () => {
    beforeEach(() => {
        vi.useFakeTimers()
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('shows the message when an item is hovered', () => {
        renderList()

        hover(screen.getByText('Second'))

        expect(screen.getByText(MESSAGE)).toBeInTheDocument()
    })

    it('shows the message when "Load more" is hovered', () => {
        renderList()

        hover(screen.getByText('Load more'))

        expect(screen.getByText(MESSAGE)).toBeInTheDocument()
    })

    it('shows the message when "Load more" gets keyboard focus', () => {
        renderList()

        act(() => {
            screen.getByRole('button', { name: 'Load more' }).focus()
            vi.advanceTimersByTime(TOOLTIP_OPEN_DELAY)
        })

        expect(screen.getByText(MESSAGE)).toBeInTheDocument()
    })

    it('hides the message when the mouse leaves the list', () => {
        renderList()
        hover(screen.getByText('First'))

        fireEvent.mouseOut(screen.getByText('First'), {
            relatedTarget: document.body,
        })
        act(() => {
            vi.advanceTimersByTime(TOOLTIP_CLOSE_DELAY)
        })

        expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument()
    })
})

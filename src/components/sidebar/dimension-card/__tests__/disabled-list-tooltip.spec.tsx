import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DisabledListTooltip } from '../disabled-list-tooltip'

const MESSAGE = 'Program indicators cannot be used in a Pivot table.'
const TOOLTIP_OPEN_DELAY = 200

const renderList = () =>
    render(
        <DisabledListTooltip message={MESSAGE}>
            <ul>
                <li data-test="dimension-list-item">First</li>
                <li data-test="dimension-list-item">Second</li>
                <li>
                    <button>Load more</button>
                </li>
            </ul>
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

    it('does not show the message over the rest of the list', () => {
        renderList()

        hover(screen.getByText('Load more'))

        expect(screen.queryByText(MESSAGE)).not.toBeInTheDocument()
    })
})

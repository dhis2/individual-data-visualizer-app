import { CaseSensitiveAlphanumericCondition } from '@components/dimension-modal/conditions-modal-content/alphanumeric-condition'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it } from 'vitest'

const StatefulCondition = ({ initial }: { initial: string }) => {
    const [condition, setCondition] = useState(initial)
    return (
        <>
            <CaseSensitiveAlphanumericCondition
                condition={condition}
                onChange={setCondition}
                onRemove={() => {}}
            />
            <output data-test="condition">{condition}</output>
        </>
    )
}

describe('CaseSensitiveAlphanumericCondition', () => {
    it.each(['NV', 'ENVELOPE'])(
        'keeps %s as the value of a "contains" filter',
        async (text) => {
            render(<StatefulCondition initial="ILIKE:" />)

            await userEvent.type(screen.getByRole('textbox'), text)

            expect(screen.getByRole('textbox')).toHaveValue(text)
            expect(screen.getByText('contains')).toBeInTheDocument()
            expect(screen.getByTestId('condition')).toHaveTextContent(
                `ILIKE:${text}`
            )
        }
    )

    it.each([
        { condition: 'EQ:NV', label: 'is empty / null' },
        { condition: 'NE:NV', label: 'is not empty / not null' },
    ])('shows no value field for $label', ({ condition, label }) => {
        render(<StatefulCondition initial={condition} />)

        expect(screen.getByText(label)).toBeInTheDocument()
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    })
})

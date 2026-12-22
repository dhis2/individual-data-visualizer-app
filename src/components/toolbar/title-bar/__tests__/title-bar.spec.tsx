import { setCurrentVis } from '@store/current-vis-slice'
import { setSavedVis } from '@store/saved-vis-slice'
import { renderWithAppWrapper } from '@test-utils/app-wrapper'
import { act, screen } from '@testing-library/react'
import type { SavedVisualization } from '@types'
import { describe, it, expect } from 'vitest'
import eventVisualization1 from '../__fixtures__/inpatient-cases-5-to-15-years-this-year.json'
import { TitleBar } from '../title-bar'

describe('TitleBar', () => {
    it('should not render a title text when the visualization is empty', async () => {
        await renderWithAppWrapper(<TitleBar />)

        expect(screen.getByTestId('title-bar')).toBeInTheDocument()
        expect(screen.queryByTestId('title-text')).not.toBeInTheDocument()
    })

    it('should render the unsaved title when editing a new visualization ', async () => {
        const { store } = await renderWithAppWrapper(<TitleBar />)

        act(() =>
            // simulate an Update click with a minimum viable visualization object
            store.dispatch(
                setCurrentVis({
                    type: 'LINE_LIST',
                    outputType: 'EVENT',
                    columns: [],
                    rows: [],
                    filters: [],
                })
            )
        )

        expect(screen.getByTestId('title-bar')).toBeInTheDocument()
        expect(screen.getByText('Unsaved visualization')).toBeInTheDocument()
    })

    it('should render the visualization title when looking at a saved visualization', async () => {
        const { store } = await renderWithAppWrapper(<TitleBar />)

        act(() =>
            store.dispatch(
                setSavedVis(
                    eventVisualization1 as unknown as SavedVisualization
                )
            )
        )

        act(() =>
            store.dispatch(
                setCurrentVis(
                    eventVisualization1 as unknown as SavedVisualization
                )
            )
        )

        expect(screen.getByTestId('title-bar')).toBeInTheDocument()
        expect(screen.getByText(eventVisualization1.name)).toBeInTheDocument()
    })

    it('should render the translated visualization title', async () => {
        const translatedVisualization = {
            ...eventVisualization1,
            displayName: 'Hospitalisés : cas de 5 à 15 ans cette année',
        } as unknown as SavedVisualization
        const { store } = await renderWithAppWrapper(<TitleBar />)

        act(() => store.dispatch(setSavedVis(translatedVisualization)))
        act(() => store.dispatch(setCurrentVis(translatedVisualization)))

        expect(screen.getByTestId('title-text')).toHaveTextContent(
            'Hospitalisés : cas de 5 à 15 ans cette année'
        )
    })

    it('should render the visualization title with the Edited label when editing a loaded visualization', async () => {
        const { store } = await renderWithAppWrapper(<TitleBar />)

        act(() =>
            store.dispatch(
                setSavedVis(
                    eventVisualization1 as unknown as SavedVisualization
                )
            )
        )

        act(() =>
            store.dispatch(
                setCurrentVis({
                    ...eventVisualization1,
                    outputType: 'ENROLLMENT',
                } as unknown as SavedVisualization)
            )
        )

        expect(screen.getByTestId('title-bar')).toBeInTheDocument()
        expect(screen.getByText(eventVisualization1.name)).toBeInTheDocument()
        expect(screen.getByText('Edited')).toBeInTheDocument()
    })
})

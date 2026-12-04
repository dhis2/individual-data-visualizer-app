import {
    addDimensionFromModal,
    expectVisTitleToEqual,
    openDimensionModal,
    selectDataSource,
    switchVisualizationType,
} from '../helpers'

/* Some event programs have a tracked entity type set, a legacy
 * misconfiguration. Save needs Update first, so an enabled Update button is
 * what shows the program is accepted. */
const PROGRAM = 'E2E: Event program with a tracked entity type'
const PIVOT_TABLE = {
    id: 'SIySSQGacPl',
    name: 'E2E: Event pivot table, event program with a tracked entity type',
}

describe('an event program that has a tracked entity type', () => {
    it('builds a pivot table that can be updated', () => {
        cy.visit('/#/new')

        selectDataSource(PROGRAM)
        switchVisualizationType('Pivot table')

        openDimensionModal('Gender')
        addDimensionFromModal('columns')

        openDimensionModal('Event org. unit')
        cy.getByDataTest('org-unit-tree').contains('Sierra Leone').click()
        addDimensionFromModal('rows')

        openDimensionModal('Event date')
        addDimensionFromModal('filters')

        cy.getByDataTest('update-button-event').should('be.enabled')
    })

    it('opens a saved pivot table that can be updated', () => {
        /* The program has no events, so the canvas shows "No data available".
         * React rethrows the error behind it to the window, even though the
         * canvas handles it, and Cypress would fail the test on it. */
        cy.on(
            'uncaught:exception',
            (error) => !error.message.includes('No data')
        )

        cy.visit(`/#/${PIVOT_TABLE.id}`)

        expectVisTitleToEqual(PIVOT_TABLE.name)
        cy.getByDataTest('canvas-error').should(
            'contain.text',
            'No data available'
        )
        cy.getByDataTest('update-button-event').should('be.enabled')
    })
})

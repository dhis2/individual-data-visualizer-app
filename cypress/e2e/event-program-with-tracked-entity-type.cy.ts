import {
    addDimensionFromModal,
    expectVisTitleToEqual,
    openDimensionModal,
    saveVisualization,
    selectDataSource,
    switchVisualizationType,
} from '../helpers'
import { deleteVisualizationsByName } from '../support/api'
import { testObjectName } from '../support/names'

/* Some event programs have a tracked entity type set, a legacy
 * misconfiguration. The program has no events, so no test checks the table. */
const PROGRAM = 'E2E: Event program with a tracked entity type'
const PIVOT_TABLE = {
    id: 'SIySSQGacPl',
    name: 'E2E: Event pivot table, event program with a tracked entity type',
}

describe('an event program that has a tracked entity type', () => {
    const names: string[] = []

    /* afterEach, because a retry starts the test again and may save another */
    afterEach(() => {
        names.splice(0).forEach(deleteVisualizationsByName)
    })

    it('builds and saves a pivot table', () => {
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

        cy.getByDataTest('update-button-event').should('be.enabled').click()

        const name = testObjectName('pivot table')
        names.push(name)
        saveVisualization(name)
        expectVisTitleToEqual(name)
        cy.location('hash').should('match', /^#\/[A-Za-z0-9]{11}$/)
    })

    it('opens a saved pivot table that can be updated', () => {
        cy.visit(`/#/${PIVOT_TABLE.id}`)

        expectVisTitleToEqual(PIVOT_TABLE.name)
        cy.getByDataTest('update-button-event').should('be.enabled')
    })
})

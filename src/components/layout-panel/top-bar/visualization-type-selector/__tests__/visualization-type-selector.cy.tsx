import { VisualizationTypeSelector } from '@components/layout-panel/top-bar/visualization-type-selector/visualization-type-selector'
import {
    visUiConfigSlice,
    initialState as visUiConfigInitialState,
} from '@store/vis-ui-config-slice'
import { MockAppWrapper, type MockOptions } from '@test-utils/app-wrapper'

const CHIP_TEAL_COLOR = 'rgb(224, 242, 241)'
const CHIP_GREY_COLOR = 'rgb(248, 249, 250)'

const stage = {
    id: 's1',
    name: 'Stage 1',
    repeatable: false,
    hideDueDate: false,
    program: { id: 'p1' },
}

const metadata = {
    p1: {
        id: 'p1',
        name: 'Program 1',
        programType: 'WITHOUT_REGISTRATION',
        programStages: [stage],
    },
    s1: stage,
    's1.eventDate': {
        id: 's1.eventDate',
        name: 'Event date',
        dimensionId: 'eventDate',
        dimensionType: 'PERIOD' as const,
        programId: 'p1',
        programStageId: 's1',
    },
    's1.ou': {
        id: 's1.ou',
        name: 'Event org. unit',
        dimensionId: 'ou',
        dimensionType: 'ORGANISATION_UNIT' as const,
        programId: 'p1',
        programStageId: 's1',
    },
    bcgDoses: {
        id: 'bcgDoses',
        name: 'BCG doses',
        dimensionId: 'bcgDoses',
        dimensionType: 'PROGRAM_INDICATOR' as const,
    },
    bcgDosesLowBirthWeight: {
        id: 'bcgDosesLowBirthWeight',
        name: 'BCG doses low birth weight',
        dimensionId: 'bcgDosesLowBirthWeight',
        dimensionType: 'PROGRAM_INDICATOR' as const,
    },
    createdBy: {
        id: 'createdBy',
        name: 'Created by',
        dimensionId: 'createdBy',
        dimensionType: 'USER' as const,
    },
    lastUpdatedBy: {
        id: 'lastUpdatedBy',
        name: 'Last updated by',
        dimensionId: 'lastUpdatedBy',
        dimensionType: 'USER' as const,
    },
}

const mockOptions: MockOptions = {
    partialStore: {
        reducer: { visUiConfig: visUiConfigSlice.reducer },
        preloadedState: {
            visUiConfig: {
                ...visUiConfigInitialState,
                layout: {
                    columns: [
                        's1.ou',
                        's1.eventDate',
                        'bcgDoses',
                        'bcgDosesLowBirthWeight',
                        'lastUpdatedBy',
                        'createdBy',
                    ],
                    rows: [],
                    filters: [],
                },
            },
        },
    },
    metadata,
}

const VIEWPORT_HEIGHT = 700

const mountSelector = (options: MockOptions = mockOptions) => {
    cy.viewport(1000, VIEWPORT_HEIGHT)
    cy.mount(
        <MockAppWrapper {...options}>
            <VisualizationTypeSelector />
        </MockAppWrapper>
    )
}

const selectPivotTable = () => {
    cy.getByDataTest('visualization-type-selector-button').click()
    cy.getByDataTest('visualization-type-selector-list')
        .contains('Pivot table')
        .click()
}

describe('<VisualizationTypeSelector />', () => {
    it('lists removed dimensions as grey chips and defaulted ones as teal chips, neither reacting to the pointer', () => {
        mountSelector()
        selectPivotTable()

        cy.getByDataTest('conversion-confirmation-panel').within(() => {
            cy.getByDataTest('static-dimension-chip').should('have.length', 6)
            cy.getByDataTest('chip-menu-button').should('not.exist')
            cy.contains(
                '[data-test="static-dimension-chip"]',
                'Event date: Last 12 months'
            )
                .realHover()
                .should('have.css', 'background-color', CHIP_TEAL_COLOR)
                .and('have.css', 'cursor', 'default')
            cy.contains('[data-test="static-dimension-chip"]', 'BCG doses')
                .realHover()
                .should('have.css', 'background-color', CHIP_GREY_COLOR)
        })
    })

    it('keeps the popover width when the confirmation replaces the type list', () => {
        mountSelector()
        cy.getByDataTest('visualization-type-selector-button').click()

        cy.getByDataTest('visualization-type-selector-list')
            .invoke('outerWidth')
            .then((listWidth) => {
                cy.getByDataTest('visualization-type-selector-list')
                    .contains('Pivot table')
                    .click()

                cy.getByDataTest('conversion-confirmation-panel').should(
                    'be.visible'
                )
                cy.getByDataTest('visualization-type-selector-list').should(
                    ($list) => {
                        expect($list.outerWidth()).to.equal(listWidth)
                    }
                )
            })

        cy.getByDataTest('conversion-confirmation-panel')
            .contains('Cancel')
            .click()

        cy.getByDataTest('visualization-type-selector-list')
            .contains('Pivot table')
            .should('be.visible')
    })
    it('scrolls a long list of dimensions and keeps the buttons in the window', () => {
        const programIndicators = Array.from({ length: 60 }, (_, index) => ({
            id: `pi${index}`,
            name: `Program indicator with a rather long name ${index}`,
            dimensionId: `pi${index}`,
            dimensionType: 'PROGRAM_INDICATOR' as const,
        }))
        mountSelector({
            partialStore: {
                reducer: { visUiConfig: visUiConfigSlice.reducer },
                preloadedState: {
                    visUiConfig: {
                        ...visUiConfigInitialState,
                        layout: {
                            columns: programIndicators.map(({ id }) => id),
                            rows: [],
                            filters: [],
                        },
                    },
                },
            },
            metadata: Object.fromEntries(
                programIndicators.map((indicator) => [indicator.id, indicator])
            ),
        })
        selectPivotTable()

        cy.getByDataTest('conversion-confirmation-panel')
            .contains('button', 'Convert')
            .should(($button) => {
                expect(
                    $button[0].getBoundingClientRect().bottom
                ).to.be.lessThan(VIEWPORT_HEIGHT)
            })
        cy.getByDataTest('conversion-discarded-dimensions')
            .parent()
            .should(($summary) => {
                expect($summary[0].scrollHeight).to.be.greaterThan(
                    $summary[0].clientHeight
                )
            })
    })
})

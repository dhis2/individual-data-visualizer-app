import { CssVariables } from '@dhis2/ui'
import { initialState as visUiConfigInitialState } from '@store/vis-ui-config-slice'
import { MockAppWrapper, type MockOptions } from '@test-utils/app-wrapper'
import type { DimensionMetadataItem, RootState } from '@types'
import type React from 'react'
import { DraggableDimensionItem } from '../draggable-dimension-item'

const testDimension: DimensionMetadataItem = {
    id: 'test-dimension',
    dimensionId: 'test-dimension',
    name: 'Test Dimension',
    dimensionType: 'DATA_ELEMENT',
    valueType: 'TEXT',
}

const createdByDimension: DimensionMetadataItem = {
    id: 'createdBy',
    dimensionId: 'createdBy',
    name: 'Created by',
    dimensionType: 'USER',
}

const pivotTableOptions: MockOptions = {
    partialStore: {
        preloadedState: {
            visUiConfig: {
                ...visUiConfigInitialState,
                visualizationType: 'PIVOT_TABLE',
            },
        } as Partial<RootState>,
    },
}

const TestWrapper: React.FC<{
    children: React.ReactNode
    options?: MockOptions
}> = ({ children, options }) => (
    <MockAppWrapper {...options}>
        {children}
        <CssVariables colors spacers theme />
    </MockAppWrapper>
)

describe('<DraggableDimensionItem />', () => {
    it('renders basic dimension item', () => {
        cy.mount(
            <TestWrapper>
                <DraggableDimensionItem dimension={testDimension} />
            </TestWrapper>
        )

        cy.getByDataTest('dimension-item').should('be.visible')
        cy.contains('Test Dimension').should('be.visible')
    })

    it('displays an add button while hovering when not selected', () => {
        cy.mount(
            <TestWrapper>
                <DraggableDimensionItem dimension={testDimension} />
            </TestWrapper>
        )

        cy.getByDataTest('add-button-test-dimension')
            .should('exist')
            .and('not.be.visible')
        cy.getByDataTest('subtract-button-test-dimension').should('not.exist')

        cy.getByDataTest('dimension-item').should('be.visible').realHover()

        cy.getByDataTest('add-button-test-dimension').should('be.visible')
        cy.getByDataTest('subtract-button-test-dimension').should('not.exist')

        cy.get('body').realHover({ position: 'bottomLeft' })
        cy.getByDataTest('add-button-test-dimension').should('not.be.visible')
    })

    it('greys out a dimension that cannot be used in the layout', () => {
        cy.mount(
            <TestWrapper options={pivotTableOptions}>
                <DraggableDimensionItem dimension={createdByDimension} />
                <DraggableDimensionItem dimension={testDimension} />
            </TestWrapper>
        )

        cy.contains('button', 'Created by').should('have.css', 'opacity', '0.5')
        cy.getByDataTest('add-button-createdBy').should('not.exist')
        cy.contains('button', 'Test Dimension').should(
            'have.css',
            'opacity',
            '1'
        )
    })
})

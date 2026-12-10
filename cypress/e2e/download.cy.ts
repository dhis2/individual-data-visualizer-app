import { downloadUrlFor, expectFileToBeSaved, stubWindowOpen } from '../helpers'

const LINE_LIST_ID = 't6SxiQdVPVs'
const PIVOT_TABLE_ID = 't6KrUiPqcd0'

const DOWNLOADS_OPENED_IN_TAB: Array<{ menuPath: string[]; urlPart: string }> =
    [
        { menuPath: ['HTML+CSS (.html+css)'], urlPart: '.html+css?' },
        { menuPath: ['JSON', 'ID'], urlPart: '.json?' },
    ]

const DOWNLOADS_SAVED_AS_FILE: Array<{
    menuPath: string[]
    extension: string
}> = [
    { menuPath: ['CSV', 'Name'], extension: 'csv' },
    { menuPath: ['Microsoft Excel', 'Code'], extension: 'xlsx' },
]

const expectDownloadToBeServed = (menuPath: string[], urlPart: string) =>
    downloadUrlFor(menuPath).then((url) => {
        expect(url).to.contain(urlPart)
        cy.request(url).its('status').should('equal', 200)
    })

const expectAllDownloadsToWork = () => {
    DOWNLOADS_OPENED_IN_TAB.forEach(({ menuPath, urlPart }) =>
        expectDownloadToBeServed(menuPath, urlPart)
    )
    DOWNLOADS_SAVED_AS_FILE.forEach(({ menuPath, extension }) =>
        expectFileToBeSaved(menuPath, extension)
    )
}

describe('download', () => {
    it('serves the line list downloads', () => {
        cy.visit(`/#/${LINE_LIST_ID}`)
        cy.getByDataTest('table-row').should('have.length.greaterThan', 0)
        stubWindowOpen()

        expectAllDownloadsToWork()
    })

    it('serves the pivot table downloads', () => {
        cy.visit(`/#/${PIVOT_TABLE_ID}`)
        cy.getByDataTest('visualization-container').should('be.visible')
        stubWindowOpen()

        expectAllDownloadsToWork()
    })
})

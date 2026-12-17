/* The app opens some downloads with window.open, which Cypress can't follow.
 * The stub catches the URL, so the test can request it. */
export const stubWindowOpen = () =>
    cy.window().then((win) => {
        cy.stub(win, 'open').as('windowOpen')
    })

const clickDownloadMenuPath = (menuPath: string[]) => {
    /* A download from a submenu leaves the menu bar in a state where clicking
     * Download closes it. Escape always resets it to closed. */
    cy.getByDataTest('dhis2-analytics-hovermenubar').trigger('keydown', {
        keyCode: 27,
    })
    cy.getByDataTest('dhis2-analytics-hovermenubar')
        .contains('Download')
        .click()
    cy.getByDataTest('dhis2-analytics-hovermenulist').should('be.visible')
    /* A label like JSON is in several submenus, so each step looks in the
     * submenu the previous step opened. */
    menuPath.forEach((label) => {
        cy.get('[data-test="dhis2-analytics-hovermenulist"]')
            .last()
            .contains('[data-test="dhis2-uicore-hovermenulistitem"]', label)
            .click()
    })
}

export const downloadUrlFor = (menuPath: string[]) => {
    cy.get<sinon.SinonStub>('@windowOpen').invoke('resetHistory')
    clickDownloadMenuPath(menuPath)

    return cy
        .get<sinon.SinonStub>('@windowOpen')
        .should('have.been.calledOnce')
        .its('firstCall.args.0')
        .then(String)
}

export const expectFileToBeSaved = (menuPath: string[], extension: string) => {
    /* The delay keeps the loader on screen long enough to assert on it. */
    cy.intercept(
        'GET',
        new RegExp(String.raw`/api/\d+/analytics/.+\.${extension}\?`),
        (req) => {
            req.on('response', (res) => {
                res.setDelay(500)
            })
        }
    ).as('savedFile')
    clickDownloadMenuPath(menuPath)

    cy.getByDataTest('dhis2-analytics-hovermenubar')
        .find('[data-test="dhis2-uicore-circularloader"]')
        .should('be.visible')
    cy.wait('@savedFile').its('response.statusCode').should('equal', 200)
    cy.getByDataTest('dhis2-analytics-hovermenubar')
        .find('[data-test="dhis2-uicore-circularloader"]')
        .should('not.exist')
}

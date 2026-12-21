// ***********************************************************
// This example support/e2e.ts is processed and
// loaded automatically before your test files.
//
// This is a great place to put global configuration and
// behavior that modifies Cypress.
//
// You can change the location of this file or turn off
// automatically serving support files with the
// 'supportFile' configuration option.
//
// You can read more here:
// https://on.cypress.io/configuration
// ***********************************************************

// Import commands.js using ES2015 syntax:
import { register as registerCypressGrep } from '@cypress/grep'
import 'cypress-real-events'
import './commands.ts'

registerCypressGrep()

Cypress.on('uncaught:exception', (err) => {
    // This prevents a benign error:
    //   This error means that ResizeObserver was not able to deliver all
    //   observations within a single animation frame. It is benign (your site
    //   will not break).
    //
    // Source: https://stackoverflow.com/a/50387233/1319140
    const errMsg = err.toString()

    if (
        errMsg.match(/ResizeObserver loop limit exceeded/) ||
        errMsg.match(
            /ResizeObserver loop completed with undelivered notifications/
        )
    ) {
        return false
    }
})

const SESSION_COOKIE_NAME = 'JSESSIONID'
const LOCAL_STORAGE_KEY = 'DHIS2_BASE_URL'

// '2.39' or 39?
const computeEnvVariableName = (instanceVersion: number | string) =>
    typeof instanceVersion === 'number'
        ? `${SESSION_COOKIE_NAME}_${instanceVersion}`
        : `${SESSION_COOKIE_NAME}_${instanceVersion.split('.').pop()}`

const findSessionCookieForBaseUrl = (
    baseUrl: string,
    cookies: Cypress.Cookie[]
) =>
    cookies.find(
        (cookie) =>
            cookie.name === SESSION_COOKIE_NAME && baseUrl.includes(cookie.path)
    )

before(() => {
    const baseUrl = Cypress.expose('dhis2BaseUrl')
    const instanceVersion = Cypress.expose('dhis2InstanceVersion')
    const hideRequestsFromLog = Cypress.expose('hideRequestsFromLog')

    if (hideRequestsFromLog) {
        // disable Cypress's default behavior of logging all XMLHttpRequests and fetches
        cy.intercept({ resourceType: /xhr|fetch/ }, { log: false })
    }

    cy.env(['dhis2Username', 'dhis2Password']).then(
        ({ dhis2Username, dhis2Password }) => {
            cy.loginByApi({
                username: dhis2Username,
                password: dhis2Password,
                baseUrl,
            })
                .its('status')
                .should('equal', 200)
        }
    )

    cy.getAllCookies()
        .should((cookies) => {
            expect(cookies.length).to.be.at.least(1)
        })
        .then((cookies) => {
            const sessionCookieForBaseUrl = findSessionCookieForBaseUrl(
                baseUrl,
                cookies
            )
            Cypress.expose(
                computeEnvVariableName(instanceVersion),
                JSON.stringify(sessionCookieForBaseUrl)
            )
        })
})

beforeEach(() => {
    const baseUrl = Cypress.expose('dhis2BaseUrl')
    const instanceVersion = Cypress.expose('dhis2InstanceVersion')
    const envVariableName = computeEnvVariableName(instanceVersion)
    const { name, value, ...options } = JSON.parse(
        Cypress.expose(envVariableName)
    )

    localStorage.setItem(LOCAL_STORAGE_KEY, baseUrl)
    cy.setCookie(name, value, options)

    cy.getAllCookies().should((cookies) => {
        const cookie = findSessionCookieForBaseUrl(baseUrl, cookies)
        expect(cookie).to.haveOwnProperty('name', 'JSESSIONID')
        expect(localStorage.getItem(LOCAL_STORAGE_KEY)).to.equal(baseUrl)
    })

    /* Cypress clears service workers only when a spec starts, so each later
     * test in a spec inherits the worker the app registered in the test before.
     * A page that loads under that worker installs a new one, and the app shell
     * reloads the page when the new one takes control. Most tests recover from
     * that reload, but a test that has already typed or clicked loses it.
     * Unregistering here makes every test start like the first one in a spec. */
    cy.wrap(null, { log: false }).then(async () => {
        const registrations = await navigator.serviceWorker.getRegistrations()
        await Promise.all(
            registrations.map((registration) => registration.unregister())
        )
    })
})

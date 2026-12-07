import { SidebarScrollContainer } from '@components/sidebar/sidebar-scroll-container'
import { CssVariables } from '@dhis2/ui'
import { useState, type ReactNode } from 'react'
import { DisabledListTooltip } from '../disabled-list-tooltip'

const MESSAGE = 'Program indicators cannot be used in a Pivot table.'
const SIDEBAR_HEIGHT = 300
const ITEM_HEIGHT = 20
const SHORT_LIST_LENGTH = 12
const SHORT_LIST_HEIGHT = SHORT_LIST_LENGTH * ITEM_HEIGHT

const OtherCards = ({ height }: { height: number }) => (
    <div
        style={{
            height,
            flexShrink: 0,
            display: 'grid',
            placeItems: 'center',
            background: '#e8edf2',
            color: '#4a5768',
        }}
    >
        Other cards
    </div>
)

/* The wrapper gives the sidebar's scroll container its height, as the
 * sidebar's flex column does in the app. Step snapshots do not keep the scroll
 * position, so the label shows it. */
const Sidebar = ({ children }: { children: ReactNode }) => {
    const [scrollTop, setScrollTop] = useState(0)
    return (
        <>
            <p style={{ margin: '0 0 4px' }}>
                Sidebar (scrolls), scrolled {scrollTop}px
            </p>
            <div
                onScrollCapture={(event) =>
                    setScrollTop((event.target as HTMLElement).scrollTop)
                }
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    height: SIDEBAR_HEIGHT,
                    width: 250,
                    outline: '2px solid #147cd7',
                }}
            >
                <SidebarScrollContainer onScrolledChange={() => undefined}>
                    {children}
                </SidebarScrollContainer>
            </div>
        </>
    )
}

/* The list starts at listTop from the top of the sidebar; a negative listTop
 * cuts off the list's top, as a sidebar scrolled down does. The cases are laid
 * out this way rather than by scrolling, because Cypress's step snapshots do
 * not keep a box's scroll position. */
const mountSidebar = ({
    itemCount,
    listTop,
}: {
    itemCount: number
    listTop: number
}) => {
    cy.viewport(800, 500)
    cy.mount(
        <>
            <CssVariables colors spacers theme />
            <Sidebar>
                {listTop > 0 && <OtherCards height={listTop} />}
                <DisabledListTooltip message={MESSAGE}>
                    {(anchorProps) => (
                        <ul
                            data-test="list"
                            style={{
                                margin: 0,
                                marginTop: Math.min(listTop, 0),
                                background: '#fff6d6',
                            }}
                            {...anchorProps}
                        >
                            {Array.from({ length: itemCount }, (_, index) => (
                                <li key={index} style={{ height: ITEM_HEIGHT }}>
                                    Indicator {index + 1}
                                </li>
                            ))}
                        </ul>
                    )}
                </DisabledListTooltip>
                <OtherCards height={SIDEBAR_HEIGHT} />
            </Sidebar>
        </>
    )
}

const getRect = (dataTest: string) =>
    document.querySelector(`[data-test="${dataTest}"]`)!.getBoundingClientRect()

const middle = (rect: DOMRect) => (rect.top + rect.bottom) / 2

/* Checks the tooltip against the boxes of the list, the part of the list that
 * is visible in the sidebar, and the sidebar, measured once Popper has moved
 * the tooltip. */
const expectTooltip = (
    check: (boxes: {
        tooltip: DOMRect
        list: DOMRect
        visible: DOMRect
        sidebar: DOMRect
    }) => void
) =>
    cy
        .getByDataTest('dimension-list-disabled-tooltip-content')
        .should(($tooltip) => {
            const tooltip = $tooltip[0].getBoundingClientRect()
            const sidebar = getRect('sidebar-scroll-container')
            const list = getRect('list')
            const visibleTop = Math.max(list.top, sidebar.top)
            const visible = new DOMRect(
                list.left,
                visibleTop,
                list.width,
                Math.min(list.bottom, sidebar.bottom) - visibleTop
            )
            expect(tooltip.left, 'beside the list').to.be.at.least(list.right)
            expect(tooltip.top, 'top in view').to.be.at.least(visible.top)
            expect(tooltip.bottom, 'bottom in view').to.be.at.most(
                visible.bottom
            )
            check({ tooltip, list, visible, sidebar })
        })

const hover = (text: string) => {
    cy.contains(text).realHover({ scrollBehavior: false })
    cy.contains(MESSAGE).should('be.visible')
}

describe('<DisabledListTooltip />', () => {
    it('centres the tooltip on a list that is fully in view', () => {
        mountSidebar({ itemCount: SHORT_LIST_LENGTH, listTop: 30 })

        hover('Indicator 6')

        expectTooltip(({ tooltip, list }) => {
            expect(middle(tooltip)).to.be.closeTo(middle(list), 2)
        })
    })

    it('shows the tooltip near the top of a list cut off by the bottom of the sidebar', () => {
        mountSidebar({
            itemCount: SHORT_LIST_LENGTH,
            listTop: SIDEBAR_HEIGHT - 3 * ITEM_HEIGHT,
        })

        hover('Indicator 1')

        expectTooltip(({ tooltip, list, visible }) => {
            expect(middle(tooltip)).to.be.closeTo(middle(visible), 2)
            expect(tooltip.top - list.top).to.be.below(3 * ITEM_HEIGHT)
        })
    })

    it('shows the tooltip near the bottom of a list cut off by the top of the sidebar', () => {
        mountSidebar({
            itemCount: SHORT_LIST_LENGTH,
            listTop: 3 * ITEM_HEIGHT - SHORT_LIST_HEIGHT,
        })

        hover('Indicator 12')

        expectTooltip(({ tooltip, list, visible }) => {
            expect(middle(tooltip)).to.be.closeTo(middle(visible), 2)
            expect(list.bottom - tooltip.bottom).to.be.below(3 * ITEM_HEIGHT)
        })
    })

    it('hides the tooltip when the list is no longer hovered', () => {
        mountSidebar({ itemCount: SHORT_LIST_LENGTH, listTop: 30 })
        hover('Indicator 6')

        cy.contains('Sidebar (scrolls)').realHover()

        cy.contains(MESSAGE).should('not.exist')
    })

    it('keeps the tooltip in the middle of the sidebar while a long list scrolls under the mouse', () => {
        mountSidebar({ itemCount: 40, listTop: 0 })
        cy.getByDataTest('sidebar-scroll-container').realHover({
            scrollBehavior: false,
        })
        cy.contains(MESSAGE).should('be.visible')
        const expectInMiddleOfSidebar = () =>
            expectTooltip(({ tooltip, sidebar }) => {
                expect(middle(tooltip)).to.be.closeTo(middle(sidebar), 2)
            })
        expectInMiddleOfSidebar()

        cy.getByDataTest('sidebar-scroll-container').realMouseWheel({
            deltaY: 150,
            scrollBehavior: false,
        })
        cy.contains(/scrolled [1-9]\d*px/)
        cy.contains(MESSAGE).should('be.visible')
        expectInMiddleOfSidebar()
    })
})

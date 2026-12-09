import { useSidebarScrollContainer } from '@components/sidebar/sidebar-scroll-container'
import { Tooltip } from '@dhis2/ui'
import {
    useMemo,
    useRef,
    type FC,
    type FocusEventHandler,
    type MouseEventHandler,
    type ReactNode,
    type RefObject,
} from 'react'

export type ListAnchorProps = {
    ref: RefObject<HTMLUListElement>
    onMouseEnter: MouseEventHandler<HTMLElement>
    onMouseLeave: MouseEventHandler<HTMLElement>
    onFocus: FocusEventHandler<HTMLElement>
    onBlur: FocusEventHandler<HTMLElement>
}

type DisabledListTooltipProps = {
    message: string
    children: (anchorProps: ListAnchorProps) => ReactNode
}

const getVisibleRect = (list: Element, scrollContainer: Element | null) => {
    const listRect = list.getBoundingClientRect()
    const containerRect = scrollContainer?.getBoundingClientRect()
    const top = Math.max(listRect.top, containerRect?.top ?? listRect.top)
    const bottom = Math.min(
        listRect.bottom,
        containerRect?.bottom ?? listRect.bottom
    )
    const height = Math.max(bottom - top, 0)
    return {
        top,
        bottom: top + height,
        left: listRect.left,
        right: listRect.right,
        width: listRect.width,
        height,
        x: listRect.left,
        y: top,
    }
}

/* The tooltip is placed against the part of the list that is visible in the
 * sidebar, so it stays beside the list while the sidebar scrolls. Popper takes
 * a virtual element as reference; its contextElement tells Popper which scroll
 * containers to follow. */
export const DisabledListTooltip: FC<DisabledListTooltipProps> = ({
    message,
    children,
}) => {
    const listRef = useRef<HTMLUListElement>(null)
    const scrollContainerRef = useSidebarScrollContainer()
    const visiblePartOfList = useMemo(
        () => ({
            getBoundingClientRect: () =>
                listRef.current
                    ? getVisibleRect(
                          listRef.current,
                          scrollContainerRef?.current ?? null
                      )
                    : new DOMRect(),
            get contextElement() {
                return listRef.current ?? undefined
            },
        }),
        [scrollContainerRef]
    )

    return (
        <Tooltip
            content={message}
            placement="right"
            dataTest="dimension-list-disabled-tooltip"
        >
            {({ ref, onMouseOver, onMouseOut, onFocus, onBlur }) => {
                ref.current = visiblePartOfList as unknown as HTMLElement
                return children({
                    ref: listRef,
                    onMouseEnter: onMouseOver,
                    onMouseLeave: onMouseOut,
                    onFocus,
                    onBlur,
                })
            }}
        </Tooltip>
    )
}

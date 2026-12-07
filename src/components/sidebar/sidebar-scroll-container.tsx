import {
    createContext,
    useContext,
    useRef,
    type FC,
    type ReactNode,
    type RefObject,
} from 'react'
import classes from './styles/sidebar-scroll-container.module.css'

const SidebarScrollContainerContext =
    createContext<RefObject<HTMLDivElement> | null>(null)

type SidebarScrollContainerProps = {
    onScrolledChange: (isScrolled: boolean) => void
    children: ReactNode
}

export const SidebarScrollContainer: FC<SidebarScrollContainerProps> = ({
    onScrolledChange,
    children,
}) => {
    const ref = useRef<HTMLDivElement>(null)
    return (
        <div
            ref={ref}
            className={classes.container}
            onScroll={(event) =>
                onScrolledChange(event.currentTarget.scrollTop > 0)
            }
            data-test="sidebar-scroll-container"
            data-dnd-auto-scroll="disabled"
        >
            <SidebarScrollContainerContext.Provider value={ref}>
                {children}
            </SidebarScrollContainerContext.Provider>
        </div>
    )
}

export const useSidebarScrollContainer = () =>
    useContext(SidebarScrollContainerContext)

import {
    createContext,
    useContext,
    useRef,
    type ComponentProps,
    type FC,
    type RefObject,
} from 'react'

const SidebarScrollContainerContext =
    createContext<RefObject<HTMLDivElement> | null>(null)

export const SidebarScrollContainer: FC<ComponentProps<'div'>> = ({
    children,
    ...props
}) => {
    const ref = useRef<HTMLDivElement>(null)
    return (
        <div ref={ref} {...props}>
            <SidebarScrollContainerContext.Provider value={ref}>
                {children}
            </SidebarScrollContainerContext.Provider>
        </div>
    )
}

export const useSidebarScrollContainer = () =>
    useContext(SidebarScrollContainerContext)

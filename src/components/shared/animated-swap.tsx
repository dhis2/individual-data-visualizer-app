import cx from 'classnames'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { FC, ReactNode } from 'react'
import classes from './styles/animated-swap.module.css'

export const SWAP_EXIT_DURATION_MS = 120

type AnimatedSwapProps = {
    viewKey: string
    /* Forward moves the views towards the inline start, back towards the
     * inline end, so going back retraces the way in. */
    direction: 'forward' | 'back'
    children: ReactNode
}

type ExitingView = { key: string; node: ReactNode }

/* The view that leaves stays mounted on top of the new one while it fades
 * out. Only the new view takes up space. */
export const AnimatedSwap: FC<AnimatedSwapProps> = ({
    viewKey,
    direction,
    children,
}) => {
    const [shownKey, setShownKey] = useState(viewKey)
    const [hasSwapped, setHasSwapped] = useState(false)
    const [exitingView, setExitingView] = useState<ExitingView | null>(null)
    const committedChildrenRef = useRef(children)

    if (shownKey !== viewKey) {
        setExitingView({ key: shownKey, node: committedChildrenRef.current })
        setShownKey(viewKey)
        setHasSwapped(true)
    }

    useLayoutEffect(() => {
        committedChildrenRef.current = children
    })

    useEffect(() => {
        if (!exitingView) {
            return
        }
        const timeout = setTimeout(
            () => setExitingView(null),
            SWAP_EXIT_DURATION_MS
        )
        return () => clearTimeout(timeout)
    }, [exitingView])

    return (
        <div className={cx(classes.swap, classes[direction])}>
            {exitingView && (
                <div
                    key={exitingView.key}
                    className={cx(classes.view, classes.exiting)}
                    style={{
                        transitionDuration: `${SWAP_EXIT_DURATION_MS}ms`,
                    }}
                    aria-hidden="true"
                >
                    {exitingView.node}
                </div>
            )}
            <div
                key={viewKey}
                className={cx(classes.view, {
                    [classes.entering]: hasSwapped,
                })}
            >
                {children}
            </div>
        </div>
    )
}

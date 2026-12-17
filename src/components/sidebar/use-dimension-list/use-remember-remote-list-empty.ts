import { useState } from 'react'

/* A list's base query does not change while it is mounted, so an empty
 * remote list stays empty and is not fetched again. `isKnownEmpty` is read
 * before the request is made, `remember` once the response is in. */
export const useRememberRemoteListEmpty = () => {
    const [isKnownEmpty, setIsKnownEmpty] = useState(false)
    const remember = (isEmptyNow: boolean): boolean => {
        if (isEmptyNow && !isKnownEmpty) {
            setIsKnownEmpty(true)
        }
        return isKnownEmpty || isEmptyNow
    }
    return { isKnownEmpty, remember }
}

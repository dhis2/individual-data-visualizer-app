import type { DimensionMetadataItem } from '@types'
import { useState } from 'react'

/* A list's base query does not change while it is mounted, so an empty
 * remote list stays empty and is not fetched again. `isKnownEmpty` is read
 * before the request is made, `remember` once a response for the whole
 * list, without search or filter, is in. */
export const useRememberRemoteListEmpty = () => {
    const [isKnownEmpty, setIsKnownEmpty] = useState(false)
    const remember = (
        wholeListDimensions: DimensionMetadataItem[] | undefined
    ): boolean => {
        const isEmptyNow = wholeListDimensions?.length === 0
        if (isEmptyNow && !isKnownEmpty) {
            setIsKnownEmpty(true)
        }
        return isKnownEmpty || isEmptyNow
    }
    return { isKnownEmpty, remember }
}

import { useEffect, useState } from 'react'

/* The value while it is settled, otherwise the last value that was: a list
 * keeps showing what it showed until the data for a new search or filter is
 * in. */
export const useSettledValue = <T>(value: T, isSettled: boolean): T => {
    const [settledValue, setSettledValue] = useState(value)
    useEffect(() => {
        if (isSettled) {
            setSettledValue(value)
        }
    }, [isSettled, value])
    return isSettled ? value : settledValue
}

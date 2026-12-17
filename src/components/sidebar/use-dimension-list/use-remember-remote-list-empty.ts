import { useAppSelector } from '@hooks'
import type { DimensionListPage } from '@modules/dimension/list-page'
import { getFilter, getSearchTerm } from '@store/dimensions-selection-slice'
import type { DimensionType } from '@types'
import { useState } from 'react'
import {
    isDimensionListNarrowed,
    type FetchedOnceBaseQuery,
    type PagedBaseQuery,
} from './query-helpers'

type UseRememberRemoteListEmptyOptions = {
    baseQuery: PagedBaseQuery | FetchedOnceBaseQuery
    dimensionTypes?: readonly DimensionType[]
}

/* A list's base query does not change while it is mounted, so an empty
 * remote list stays empty and is not fetched again. `isKnownEmpty` is read
 * before the request is made, `remember` once its response is in. */
export const useRememberRemoteListEmpty = ({
    baseQuery,
    dimensionTypes,
}: UseRememberRemoteListEmptyOptions) => {
    const searchTerm = useAppSelector(getSearchTerm)
    const filter = useAppSelector(getFilter)
    const [isKnownEmpty, setIsKnownEmpty] = useState(false)
    const isNarrowed = isDimensionListNarrowed({
        baseQuery,
        dimensionTypes,
        searchTerm,
        filter,
    })

    const remember = (response: DimensionListPage | undefined): boolean => {
        const isEmptyNow = !isNarrowed && response?.dimensions.length === 0
        if (isEmptyNow && !isKnownEmpty) {
            setIsKnownEmpty(true)
        }
        return isKnownEmpty || isEmptyNow
    }
    return { isKnownEmpty, remember }
}

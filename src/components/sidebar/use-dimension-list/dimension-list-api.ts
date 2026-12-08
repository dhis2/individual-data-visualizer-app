import { api } from '@api/api'
import { isObject } from '@modules/utils/guards'
import type { SingleQuery } from '@types'

const TEN_MINUTES_IN_SECONDS = 600

const getNextPage = (response: unknown): number | undefined => {
    if (!isObject(response) || !isObject(response.pager)) {
        return undefined
    }
    const { page, pageCount } = response.pager
    return typeof page === 'number' &&
        typeof pageCount === 'number' &&
        page < pageCount
        ? page + 1
        : undefined
}

const isPagedQuery = (query: SingleQuery): boolean =>
    query.params?.paging !== false

export const dimensionListApi = api.injectEndpoints({
    endpoints: (builder) => ({
        dimensionList: builder.infiniteQuery<unknown, SingleQuery, number>({
            keepUnusedDataFor: TEN_MINUTES_IN_SECONDS,
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: getNextPage,
            },
            query: ({ queryArg, pageParam }) =>
                isPagedQuery(queryArg)
                    ? {
                          ...queryArg,
                          params: { ...queryArg.params, page: pageParam },
                      }
                    : queryArg,
        }),
    }),
})

export const { useDimensionListInfiniteQuery } = dimensionListApi

import { api } from '@api/api'
import type { BaseQueryApiWithExtraArg } from '@api/custom-base-query'
import { parseEngineError } from '@api/parse-engine-error'
import {
    toDimensionListPage,
    type DimensionListPage,
} from '@modules/dimension/list-page'
import type { SingleQuery } from '@types'

const TEN_MINUTES_IN_SECONDS = 600

const withPage = (query: SingleQuery, page: number): SingleQuery =>
    query.params?.paging === false
        ? query
        : { ...query, params: { ...query.params, page } }

export const dimensionListApi = api.injectEndpoints({
    endpoints: (builder) => ({
        dimensionList: builder.infiniteQuery<
            DimensionListPage,
            SingleQuery,
            number
        >({
            keepUnusedDataFor: TEN_MINUTES_IN_SECONDS,
            infiniteQueryOptions: {
                initialPageParam: 1,
                getNextPageParam: (lastPage) => lastPage.nextPage,
            },
            async queryFn(
                { queryArg, pageParam },
                apiArg: BaseQueryApiWithExtraArg
            ) {
                const { engine } = apiArg.extra
                try {
                    const response = await engine.query({
                        data: withPage(queryArg, pageParam),
                    })
                    return {
                        data: toDimensionListPage(response.data, queryArg),
                    }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),
        dimensionListAll: builder.query<DimensionListPage, SingleQuery>({
            keepUnusedDataFor: TEN_MINUTES_IN_SECONDS,
            async queryFn(queryArg, apiArg: BaseQueryApiWithExtraArg) {
                const { engine } = apiArg.extra
                try {
                    const response = await engine.query({ data: queryArg })
                    return {
                        data: toDimensionListPage(response.data, queryArg),
                    }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),
    }),
})

export const { useDimensionListInfiniteQuery, useDimensionListAllQuery } =
    dimensionListApi

/* useDataEngine, not the RTK-query hooks: the Redux store is created from the
 * cached data, so it does not exist yet. */
// eslint-disable-next-line no-restricted-imports
import { useDataEngine } from '@dhis2/app-runtime'
import { useEffect, useState } from 'react'

type DataEngine = ReturnType<typeof useDataEngine>
type ProgramIndicatorCountsPage = {
    programs: Array<{ id: string; programIndicators: number }>
}

/* The Gist API has no unpaged lists and caps a page at 1000 items. Its pager
 * links a next page from every page that has items, so only a full page
 * means there may be more. */
const PAGE_SIZE = 1000

const fetchProgramIndicatorCountsPage = async (
    engine: DataEngine,
    page: number
): Promise<ProgramIndicatorCountsPage> => {
    const { counts } = await engine.query({
        counts: {
            resource: 'programs/gist',
            params: {
                fields: 'id,programIndicators::size',
                pageSize: PAGE_SIZE,
                page,
            },
        },
    })
    return counts as ProgramIndicatorCountsPage
}

const fetchProgramIdsWithProgramIndicators = async (
    engine: DataEngine
): Promise<string[]> => {
    const programIds: string[] = []
    let page = 1
    let hasNextPage = true
    while (hasNextPage) {
        const { programs } = await fetchProgramIndicatorCountsPage(engine, page)
        for (const program of programs) {
            if (program.programIndicators > 0) {
                programIds.push(program.id)
            }
        }
        hasNextPage = programs.length === PAGE_SIZE
        page++
    }
    return programIds
}

type ProgramIdsWithProgramIndicatorsResult = {
    data?: string[]
    error?: Error
}

/* Gist counts only the program indicators the user can read, so a program
 * whose program indicators are all hidden from the user counts as having
 * none. */
export const useProgramIdsWithProgramIndicators =
    (): ProgramIdsWithProgramIndicatorsResult => {
        const engine = useDataEngine()
        const [result, setResult] =
            useState<ProgramIdsWithProgramIndicatorsResult>({})

        useEffect(() => {
            let isCancelled = false
            fetchProgramIdsWithProgramIndicators(engine).then(
                (data) => {
                    if (!isCancelled) {
                        setResult({ data })
                    }
                },
                (error: Error) => {
                    if (!isCancelled) {
                        setResult({ error })
                    }
                }
            )
            return () => {
                isCancelled = true
            }
        }, [engine])

        return result
    }

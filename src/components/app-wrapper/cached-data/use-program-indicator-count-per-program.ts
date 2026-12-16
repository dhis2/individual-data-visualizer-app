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

export type ProgramIndicatorCountPerProgram = Record<string, number>

const fetchProgramIndicatorCountPerProgram = async (
    engine: DataEngine
): Promise<ProgramIndicatorCountPerProgram> => {
    const countPerProgram: ProgramIndicatorCountPerProgram = {}
    let page = 1
    let hasNextPage = true
    while (hasNextPage) {
        const { programs } = await fetchProgramIndicatorCountsPage(engine, page)
        for (const program of programs) {
            countPerProgram[program.id] = program.programIndicators
        }
        hasNextPage = programs.length === PAGE_SIZE
        page++
    }
    return countPerProgram
}

type ProgramIndicatorCountPerProgramResult = {
    programIndicatorCountPerProgram: ProgramIndicatorCountPerProgram
    loading: boolean
}

/* Empty when the request failed: the sidebar can do without the counts. Gist
 * counts only the program indicators the user can read, so a program whose
 * program indicators are all hidden from the user counts as having none. */
export const useProgramIndicatorCountPerProgram =
    (): ProgramIndicatorCountPerProgramResult => {
        const engine = useDataEngine()
        const [result, setResult] =
            useState<ProgramIndicatorCountPerProgramResult>({
                programIndicatorCountPerProgram: {},
                loading: true,
            })

        useEffect(() => {
            let isCancelled = false
            const settle = (
                programIndicatorCountPerProgram: ProgramIndicatorCountPerProgram
            ) => {
                if (!isCancelled) {
                    setResult({
                        programIndicatorCountPerProgram,
                        loading: false,
                    })
                }
            }
            fetchProgramIndicatorCountPerProgram(engine).then(settle, () =>
                settle({})
            )
            return () => {
                isCancelled = true
            }
        }, [engine])

        return result
    }

import { currentVisSlice } from '@store/current-vis-slice'
import { renderHookWithReduxStoreProvider } from '@test-utils/render-with-redux-store-provider'
import { setupStore } from '@test-utils/setup-store'
import { act } from '@testing-library/react'
import type { CurrentVisualization } from '@types'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { SessionEndedError, saveFile } from '../save-file'
import type { DownloadFn } from '../types'
import { useDownload } from '../use-download'

const showAlert = vi.hoisted(() => vi.fn())

vi.mock('@dhis2/app-runtime', () => ({
    useAlert: () => ({ show: showAlert }),
    useConfig: () => ({ baseUrl: 'https://test.tld', apiVersion: 43 }),
    useDataEngine: () => ({}),
}))

vi.mock('../save-file', async (importOriginal) => ({
    ...(await importOriginal<object>()),
    saveFile: vi.fn().mockResolvedValue(undefined),
}))

vi.mock(
    '@components/app-wrapper/metadata-provider/metadata-provider',
    async () => {
        const { createMetadataStoreStub } =
            await import('@test-utils/metadata-store-stub')
        const metadataStore = createMetadataStoreStub()
        return { useMetadataStore: () => metadataStore }
    }
)

vi.mock('@hooks', async () => {
    const { useSelector } = await import('react-redux')
    return {
        useAppSelector: useSelector,
        useCurrentUser: () => ({ settings: { displayProperty: 'name' } }),
    }
})

const makeEventVis = (
    overrides: Partial<CurrentVisualization> = {}
): CurrentVisualization =>
    ({
        type: 'LINE_LIST',
        outputType: 'EVENT',
        columns: [],
        rows: [],
        filters: [],
        programDimensions: [{ id: 'prog-1', programStages: [] }],
        ...overrides,
    }) as unknown as CurrentVisualization

const makeTeiVis = (
    overrides: Partial<CurrentVisualization> = {}
): CurrentVisualization =>
    makeEventVis({
        outputType: 'TRACKED_ENTITY_INSTANCE',
        trackedEntityType: { id: 'tet-1', name: 'Person' },
        ...overrides,
    } as Partial<CurrentVisualization>)

const renderDownload = (currentVis: CurrentVisualization) => {
    const store = setupStore(
        { [currentVisSlice.name]: currentVisSlice.reducer },
        { [currentVisSlice.name]: currentVis }
    )
    return renderHookWithReduxStoreProvider(() => useDownload(), store)
}

type DownloadResult = { current: { download: DownloadFn } }

const startDownload = (
    result: DownloadResult,
    args: Parameters<DownloadFn>[0]
) =>
    act(async () => {
        result.current.download(args)
    })

const getSavedUrl = (): URL => vi.mocked(saveFile).mock.calls[0][0]

describe('useDownload', () => {
    let openSpy: ReturnType<typeof vi.spyOn>

    beforeEach(() => {
        openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    })

    afterEach(() => {
        vi.restoreAllMocks()
    })

    describe('LINE_LIST', () => {
        it('opens an HTML+CSS table download in a new tab', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'html+css' })

            expect(openSpy.mock.calls[0][1]).toBe('_blank')
        })

        it('saves a CSV table as a file', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            expect(saveFile).toHaveBeenCalledOnce()
            expect(openSpy).not.toHaveBeenCalled()
        })

        it.each(['xls', 'xlsx', 'csv'] as const)(
            'saves a plain %s download as a file',
            async (format) => {
                const { result } = renderDownload(makeEventVis())

                await startDownload(result, {
                    type: 'plain',
                    format,
                    idScheme: 'UID',
                })

                expect(saveFile).toHaveBeenCalledOnce()
                expect(openSpy).not.toHaveBeenCalled()
            }
        )

        it('opens a plain JSON download in a new tab', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, {
                type: 'plain',
                format: 'json',
                idScheme: 'UID',
            })

            expect(openSpy.mock.calls[0][1]).toBe('_blank')
        })

        it('sends outputIdScheme=NAME and dataIdScheme=NAME for a table download', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            const params = getSavedUrl().searchParams
            expect(params.get('outputIdScheme')).toBe('NAME')
            expect(params.get('dataIdScheme')).toBe('NAME')
        })

        it('sends the requested idScheme as outputIdScheme for a plain download', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, {
                type: 'plain',
                format: 'csv',
                idScheme: 'UID',
            })

            expect(getSavedUrl().searchParams.get('outputIdScheme')).toBe('UID')
        })

        it('sends outputIdScheme=NAME for a plain download with idScheme NAME', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, {
                type: 'plain',
                format: 'csv',
                idScheme: 'NAME',
            })

            const params = getSavedUrl().searchParams
            expect(params.get('outputIdScheme')).toBe('NAME')
            expect(params.get('dataIdScheme')).toBe('NAME')
        })

        it('forces both schemes on a table download for an enrollment output type', async () => {
            const { result } = renderDownload(
                makeEventVis({ outputType: 'ENROLLMENT' })
            )

            await startDownload(result, { type: 'table', format: 'csv' })

            const url = getSavedUrl()
            expect(url.pathname).toContain('/enrollments/query/')
            expect(url.searchParams.get('outputIdScheme')).toBe('NAME')
            expect(url.searchParams.get('dataIdScheme')).toBe('NAME')
        })

        it('forces both schemes on a table download for a tracked entity output type', async () => {
            const { result } = renderDownload(makeTeiVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            const url = getSavedUrl()
            expect(url.pathname).toContain('/trackedEntities/query/')
            expect(url.searchParams.get('outputIdScheme')).toBe('NAME')
            expect(url.searchParams.get('dataIdScheme')).toBe('NAME')
        })

        it('sends the requested idScheme as outputIdScheme for a plain download of a tracked entity output type', async () => {
            const { result } = renderDownload(makeTeiVis())

            await startDownload(result, {
                type: 'plain',
                format: 'csv',
                idScheme: 'UID',
            })

            expect(getSavedUrl().searchParams.get('outputIdScheme')).toBe('UID')
        })
    })

    describe('PIVOT_TABLE', () => {
        const makePivotVis = () => makeEventVis({ type: 'PIVOT_TABLE' })

        it('opens an HTML+CSS table download in a new tab', async () => {
            const { result } = renderDownload(makePivotVis())

            await startDownload(result, { type: 'table', format: 'html+css' })

            expect(openSpy.mock.calls[0][1]).toBe('_blank')
        })

        it('saves a CSV table as a file', async () => {
            const { result } = renderDownload(makePivotVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            expect(saveFile).toHaveBeenCalledOnce()
            expect(openSpy).not.toHaveBeenCalled()
        })

        it.each(['xls', 'xlsx', 'csv'] as const)(
            'saves a plain %s download as a file',
            async (format) => {
                const { result } = renderDownload(makePivotVis())

                await startDownload(result, {
                    type: 'plain',
                    format,
                    idScheme: 'UID',
                })

                expect(saveFile).toHaveBeenCalledOnce()
                expect(openSpy).not.toHaveBeenCalled()
            }
        )

        it('opens a plain JSON download in a new tab', async () => {
            const { result } = renderDownload(makePivotVis())

            await startDownload(result, {
                type: 'plain',
                format: 'json',
                idScheme: 'UID',
            })

            expect(openSpy.mock.calls[0][1]).toBe('_blank')
        })

        it('sends outputIdScheme=NAME for a table download', async () => {
            const { result } = renderDownload(makePivotVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            const params = getSavedUrl().searchParams
            expect(params.get('outputIdScheme')).toBe('NAME')
            expect(params.get('dataIdScheme')).toBe('NAME')
        })

        it('sends the requested idScheme as outputIdScheme for a plain download', async () => {
            const { result } = renderDownload(makePivotVis())

            await startDownload(result, {
                type: 'plain',
                format: 'csv',
                idScheme: 'UID',
            })

            expect(getSavedUrl().searchParams.get('outputIdScheme')).toBe('UID')
        })

        it('forces both schemes on a table download for an enrollment output type', async () => {
            const { result } = renderDownload(
                makeEventVis({
                    type: 'PIVOT_TABLE',
                    outputType: 'ENROLLMENT',
                })
            )

            await startDownload(result, { type: 'table', format: 'csv' })

            const url = getSavedUrl()
            expect(url.pathname).toContain('/enrollments/aggregate/')
            expect(url.searchParams.get('outputIdScheme')).toBe('NAME')
            expect(url.searchParams.get('dataIdScheme')).toBe('NAME')
        })
    })

    describe('saving a file', () => {
        const deferSave = () => {
            const save = Promise.withResolvers<void>()
            vi.mocked(saveFile).mockReturnValueOnce(save.promise)
            return save
        }

        it('is downloading until the file is saved', async () => {
            const save = deferSave()
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            expect(result.current.isDownloading).toBe(true)
            expect(result.current.isDownloadDisabled).toBe(true)

            await act(async () => save.resolve())

            expect(result.current.isDownloading).toBe(false)
            expect(result.current.isDownloadDisabled).toBe(false)
        })

        it('ignores a second download started in the same render', async () => {
            deferSave()
            const { result } = renderDownload(makeEventVis())

            await act(async () => {
                result.current.download({ type: 'table', format: 'csv' })
                result.current.download({ type: 'table', format: 'xlsx' })
            })

            expect(saveFile).toHaveBeenCalledOnce()
        })

        it('opens a download in a new tab while a file is downloading', async () => {
            deferSave()
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })
            await startDownload(result, { type: 'table', format: 'html+css' })

            expect(openSpy).toHaveBeenCalledOnce()
        })

        it('ignores another download while a file is downloading', async () => {
            deferSave()
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })
            await startDownload(result, { type: 'table', format: 'xlsx' })

            expect(saveFile).toHaveBeenCalledOnce()
        })

        it('stops downloading and says the file could not be downloaded when saving fails', async () => {
            vi.mocked(saveFile).mockRejectedValueOnce(
                new TypeError('Failed to fetch')
            )
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            expect(showAlert).toHaveBeenCalledWith(
                'The file could not be downloaded'
            )
            expect(result.current.isDownloading).toBe(false)
        })

        it('asks the user to log in again when the session has ended', async () => {
            vi.mocked(saveFile).mockRejectedValueOnce(new SessionEndedError())
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'csv' })

            expect(showAlert).toHaveBeenCalledWith(
                'Your session has ended. Log in again to download the file.'
            )
        })

        it('is not downloading while a download opens in a new tab', async () => {
            const { result } = renderDownload(makeEventVis())

            await startDownload(result, { type: 'table', format: 'html+css' })

            expect(result.current.isDownloading).toBe(false)
        })
    })
})

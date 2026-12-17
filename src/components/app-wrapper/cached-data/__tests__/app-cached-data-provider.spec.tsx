import {
    AppCachedDataProvider,
    useAppCachedData,
    useIsProgramWithProgramIndicators,
} from '@components/app-wrapper/cached-data/app-cached-data-provider'
import { CachedDataProvider } from '@components/app-wrapper/cached-data/cached-data-provider'
import { CustomDataProvider } from '@dhis2/app-runtime'
import { ConfigProvider } from '@dhis2/app-service-config'
import { UserProvider } from '@dhis2/app-service-user'
import meData from '@test-utils/__fixtures__/me.json'
import organisationUnitLevelsData from '@test-utils/__fixtures__/organisation-unit-levels.json'
import organisationUnitsData from '@test-utils/__fixtures__/organisation-units.json'
import systemSettingsData from '@test-utils/__fixtures__/system-settings.json'
import { stubCachedData } from '@test-utils/cached-data-stub'
import {
    mockPeriodTypesQueryData,
    mockRuntimeConfig,
} from '@test-utils/server-mocks'
import { render, screen } from '@testing-library/react'
import type { ComponentProps } from 'react'
import { expect, describe, it, vi } from 'vitest'

type QueryData = ComponentProps<typeof CustomDataProvider>['data']

type GistQuery = { params?: Record<string, unknown> }

/* Like Gist, every page that has items links a next page. */
const gistPage = (
    page: number,
    programs: Array<{ id: string; programIndicators: number }>
) => ({
    pager: { page, pageSize: 1000, nextPage: `page-${page + 1}-url` },
    programs,
})
const fullFirstGistPage = gistPage(1, [
    { id: 'progWithPis', programIndicators: 2 },
    { id: 'progWithoutPis', programIndicators: 0 },
    ...Array.from({ length: 998 }, (_, index) => ({
        id: `filler${index}`,
        programIndicators: 0,
    })),
])
const lastGistPage = gistPage(2, [{ id: 'progOnPage2', programIndicators: 3 }])
const programIndicatorCounts = async (_type: string, query: GistQuery) =>
    query.params?.page === 2 ? lastGistPage : fullFirstGistPage

const serverData: QueryData = {
    organisationUnitLevels: organisationUnitLevelsData,
    organisationUnits: organisationUnitsData,
    systemSettings: systemSettingsData,
    'programs/gist': programIndicatorCounts,
    ...mockPeriodTypesQueryData,
}

const withoutResource = (resource: string): QueryData =>
    Object.fromEntries(
        Object.entries(serverData).filter(([key]) => key !== resource)
    )

const CachedDataSummary = () => {
    const { currentUser, relativePeriodsNames } = useAppCachedData()

    return (
        <div data-test="summary">
            {currentUser.username}: {relativePeriodsNames.LAST_YEAR} (
            {currentUser.settings.uiLocale})
        </div>
    )
}

const ProgramIndicatorsSummary = ({ programId }: { programId: string }) => (
    <div data-test={`has-program-indicators-${programId}`}>
        {String(useIsProgramWithProgramIndicators(programId))}
    </div>
)

const renderProvider = (data: QueryData, userInfo = meData) =>
    render(
        <ConfigProvider config={mockRuntimeConfig}>
            <CustomDataProvider data={data}>
                <UserProvider userInfo={userInfo}>
                    <AppCachedDataProvider>
                        <CachedDataSummary />
                        <ProgramIndicatorsSummary programId="progWithPis" />
                        <ProgramIndicatorsSummary programId="progWithoutPis" />
                        <ProgramIndicatorsSummary programId="progOnPage2" />
                        <ProgramIndicatorsSummary programId="progNotCounted" />
                    </AppCachedDataProvider>
                </UserProvider>
            </CustomDataProvider>
        </ConfigProvider>
    )

describe('AppCachedDataProvider', () => {
    it('provides the current user, the query data and the relative period names', async () => {
        renderProvider(serverData)

        expect(await screen.findByTestId('summary')).toHaveTextContent(
            `${meData.username}: Last year (en)`
        )
    })

    it('provides the user locale in a form Intl accepts', async () => {
        renderProvider(serverData, {
            ...meData,
            settings: { ...meData.settings, keyUiLocale: 'pt_BR' },
        })

        expect(await screen.findByTestId('summary')).toHaveTextContent(
            '(pt-BR)'
        )
    })

    it('tells which programs have program indicators, across all pages', async () => {
        renderProvider(serverData)

        expect(
            await screen.findByTestId('has-program-indicators-progWithPis')
        ).toHaveTextContent('true')
        expect(
            screen.getByTestId('has-program-indicators-progWithoutPis')
        ).toHaveTextContent('false')
        expect(
            screen.getByTestId('has-program-indicators-progOnPage2')
        ).toHaveTextContent('true')
    })

    it('treats a program without a count as having program indicators', async () => {
        renderProvider(serverData)

        expect(
            await screen.findByTestId('has-program-indicators-progNotCounted')
        ).toHaveTextContent('true')
    })

    it('stops at the first page that is not full', async () => {
        const shortPage = gistPage(1, [
            { id: 'progWithPis', programIndicators: 2 },
        ])
        const countsFromOnePage = vi.fn(async () => shortPage)
        renderProvider({ ...serverData, 'programs/gist': countsFromOnePage })

        expect(
            await screen.findByTestId('has-program-indicators-progWithPis')
        ).toHaveTextContent('true')
        expect(countsFromOnePage).toHaveBeenCalledTimes(1)
    })

    it.each([
        { data: 'the org units', resource: 'organisationUnits' },
        {
            data: 'the relative period names',
            resource: 'configuration/dataOutputPeriodTypes',
        },
    ])('shows an error when loading $data fails', async ({ resource }) => {
        renderProvider(withoutResource(resource))

        expect(await screen.findByText('Network error')).toBeInTheDocument()
        expect(screen.queryByTestId('summary')).not.toBeInTheDocument()
    })

    it('treats every program as having program indicators when the counts fail to load', async () => {
        renderProvider(withoutResource('programs/gist'))

        expect(await screen.findByTestId('summary')).toBeInTheDocument()
        expect(
            screen.getByTestId('has-program-indicators-progWithoutPis')
        ).toHaveTextContent('true')
    })
})

describe('useAppCachedData', () => {
    it('throws when the cached data comes from the plugin', () => {
        vi.spyOn(console, 'error').mockImplementation(() => undefined)

        expect(() =>
            render(
                <CachedDataProvider data={stubCachedData()}>
                    <CachedDataSummary />
                </CachedDataProvider>
            )
        ).toThrow('useAppCachedData can only be used in the app')
    })
})

import { api } from '@api/api'
import type { RootState, AppDispatch, AppStore } from '@store/store'
// eslint-disable-next-line no-restricted-imports
import { useDispatch, useSelector, useStore } from 'react-redux'

// Use throughout your app instead of plain `useDispatch` and `useSelector`
export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()
export const useAppStore = useStore.withTypes<AppStore>()
export { useCurrentUser } from '@components/app-wrapper/cached-data/cached-data-provider'
export {
    useAppCachedData,
    useSystemSettings,
    useRootOrgUnits,
    useOrgUnitLevels,
    useIsProgramWithProgramIndicators,
} from '@components/app-wrapper/cached-data/app-cached-data-provider'
export {
    useMetadataItem,
    useMetadataItems,
    useAddMetadata,
    useMetadataStore,
    useProgramStageMetadataItem,
    useOptionSetMetadataItem,
    useLegendSetMetadataItem,
    useOrganisationUnitMetadataItem,
    useUserOrgUnitMetadataItem,
    useDimensionMetadataItem,
    useDimensionMetadataItems,
} from '@components/app-wrapper/metadata-provider/metadata-provider'

/* Note that useRtkQuery and useRtkLazyQuery accept both a complex query object
 * (as useDataQuery from @dhis2/app-runtime) which can be used to query multiple
 * resource at once, as well as a simple query object which can be used to query
 * one resource at a time. The advantage of adding this is that you avoid having
 * to work with nested objects in the query definition or the data. */
export * from './use-rtk-query'
export * from './use-rtk-lazy-query'
export * from './use-conditions-texts'
export * from './use-dimension-value-texts'
export * from './use-options-field'
export * from './use-stable-callback'
export * from './use-layout-context'
export * from './use-set-cell-value'
export * from './use-output-type-label'
export * from './use-cross-tet-mismatch'
export * from './use-dimension-layout-blocked-message'
export * from './intl'

export const { useMutateMutation: useRtkMutation } = api

export type UseRtkMutationResult = ReturnType<typeof useRtkMutation>

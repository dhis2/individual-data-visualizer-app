import { visTypeDisplayNames } from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import { useAppSelector } from '@hooks'
import { isDimensionTypeUnsupportedByVisType } from '@modules/dimension/blocking'
import { getVisUiConfigVisualizationType } from '@store/vis-ui-config-slice'

export const useProgramIndicatorsDisabledMessage = (): string | undefined => {
    const visualizationType = useAppSelector(getVisUiConfigVisualizationType)
    if (
        !isDimensionTypeUnsupportedByVisType(
            'PROGRAM_INDICATOR',
            visualizationType
        )
    ) {
        return undefined
    }
    return i18n.t('Program indicators cannot be used in a {{- visType}}.', {
        visType: visTypeDisplayNames[visualizationType],
    })
}

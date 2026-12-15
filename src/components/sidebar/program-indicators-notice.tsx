import { CardDisabledNotice } from '@components/sidebar/dimension-card/card-disabled-notice'
import i18n from '@dhis2/d2-i18n'
import { useAppSelector } from '@hooks'
import { getVisUiConfigVisualizationType } from '@store/vis-ui-config-slice'
import type { FC } from 'react'

export const ProgramIndicatorsNotice: FC = () => {
    const visualizationType = useAppSelector(getVisUiConfigVisualizationType)
    if (visualizationType === 'LINE_LIST') {
        return null
    }
    return (
        <CardDisabledNotice
            message={i18n.t(
                'Program indicators can only be used in line lists.'
            )}
        />
    )
}

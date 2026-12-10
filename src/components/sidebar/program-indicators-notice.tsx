import i18n from '@dhis2/d2-i18n'
import { NoticeBox } from '@dhis2/ui'
import { useAppSelector } from '@hooks'
import { getVisUiConfigVisualizationType } from '@store/vis-ui-config-slice'
import type { FC } from 'react'
import classes from './styles/program-indicators-notice.module.css'

export const ProgramIndicatorsNotice: FC = () => {
    const visualizationType = useAppSelector(getVisUiConfigVisualizationType)
    if (visualizationType === 'LINE_LIST') {
        return null
    }
    return (
        <div
            className={classes.container}
            data-test="program-indicators-notice"
        >
            <NoticeBox dense>
                {i18n.t('Program indicators can only be used in line lists.')}
            </NoticeBox>
        </div>
    )
}

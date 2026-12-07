import { StaticChip } from '@components/layout-panel/axis/static-chip'
import i18n from '@dhis2/d2-i18n'
import { useListFormatter } from '@hooks'
import type { FC } from 'react'
import { conversionCopy } from './conversion-copy'
import classes from './styles/conversion-summary.module.css'
import type {
    ConfirmableVisType,
    ConversionChanges,
} from './use-vis-type-conversion'

type ConversionSummaryProps = ConversionChanges & {
    targetVisType: ConfirmableVisType
}

export const ConversionSummary: FC<ConversionSummaryProps> = ({
    targetVisType,
    discardedDimensions,
    defaultedDimensions,
}) => {
    const listFormatter = useListFormatter({ type: 'conjunction' })

    return (
        <div className={classes.summary}>
            {discardedDimensions.length > 0 && (
                <section
                    className={classes.section}
                    data-test="conversion-discarded-dimensions"
                >
                    <h4 className={classes.heading}>
                        {conversionCopy[
                            targetVisType
                        ].getDiscardedDimensionsLabel(
                            discardedDimensions.length
                        )}
                    </h4>
                    <div className={classes.chips}>
                        {discardedDimensions.map((dimension) => (
                            <StaticChip
                                key={dimension.id}
                                dimensionType={dimension.dimensionType}
                                dimensionName={dimension.name}
                                isMuted
                            />
                        ))}
                    </div>
                </section>
            )}
            {defaultedDimensions.length > 0 && (
                <section
                    className={classes.section}
                    data-test="conversion-defaulted-dimensions"
                >
                    <h4 className={classes.heading}>
                        {i18n.t(
                            '{{count}} dimension with a missing required selection will use a default',
                            {
                                count: defaultedDimensions.length,
                                defaultValue:
                                    '{{count}} dimension with a missing required selection will use a default',
                                defaultValue_plural:
                                    '{{count}} dimensions with a missing required selection will use a default',
                            }
                        )}
                    </h4>
                    <div className={classes.chips}>
                        {defaultedDimensions.map(
                            ({ dimension, defaultItemNames }) => (
                                <StaticChip
                                    key={dimension.id}
                                    dimensionType={dimension.dimensionType}
                                    dimensionName={i18n.t(
                                        '{{- dimensionName}}: {{- selection}}',
                                        {
                                            dimensionName: dimension.name,
                                            selection:
                                                listFormatter.format(
                                                    defaultItemNames
                                                ),
                                            nsSeparator: '^^',
                                        }
                                    )}
                                />
                            )
                        )}
                    </div>
                </section>
            )}
        </div>
    )
}

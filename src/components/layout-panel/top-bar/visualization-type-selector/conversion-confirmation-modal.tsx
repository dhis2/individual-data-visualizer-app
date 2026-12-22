import { visTypeDisplayNames } from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import {
    Button,
    ButtonStrip,
    Modal,
    ModalActions,
    ModalContent,
    ModalTitle,
} from '@dhis2/ui'
import { useListFormatter } from '@hooks'
import type { VisualizationType } from '@types'
import type { FC, ReactNode } from 'react'
import { DimensionDisplayChip } from './dimension-display-chip'
import classes from './styles/conversion-confirmation-modal.module.css'
import type { ConversionChanges } from './use-vis-type-conversion'

type ChipSectionProps = {
    heading: string
    dataTest: string
    children: ReactNode
}

const ChipSection: FC<ChipSectionProps> = ({ heading, dataTest, children }) => (
    <section className={classes.section} data-test={dataTest}>
        <h2 className={classes.heading}>{heading}</h2>
        <div className={classes.chips}>{children}</div>
    </section>
)

type ConversionConfirmationModalProps = ConversionChanges & {
    targetVisType: VisualizationType
    onConfirm: () => void
    onCancel: () => void
}

export const ConversionConfirmationModal: FC<
    ConversionConfirmationModalProps
> = ({
    targetVisType,
    discardedDimensions,
    defaultedDimensions,
    onConfirm,
    onCancel,
}) => {
    const listFormatter = useListFormatter({ type: 'conjunction' })
    const hasDefaultedDimensions = defaultedDimensions.length > 0

    const discardedHeading = i18n.t(
        '{{count}} dimension not supported in pivot tables will be removed',
        {
            count: discardedDimensions.length,
            defaultValue:
                '{{count}} dimension not supported in pivot tables will be removed',
            defaultValue_plural:
                '{{count}} dimensions not supported in pivot tables will be removed',
        }
    )
    const defaultedHeading = i18n.t(
        '{{count}} dimension with a missing required selection will use a default',
        {
            count: defaultedDimensions.length,
            defaultValue:
                '{{count}} dimension with a missing required selection will use a default',
            defaultValue_plural:
                '{{count}} dimensions with a missing required selection will use a default',
        }
    )
    const getDefaultedLabel = ({
        dimension,
        defaultItemNames,
    }: ConversionChanges['defaultedDimensions'][number]) =>
        i18n.t('{{- dimensionName}}: {{- selection}}', {
            dimensionName: dimension.name,
            selection: listFormatter.format(defaultItemNames),
            nsSeparator: '^^',
        })

    return (
        <Modal
            onClose={onCancel}
            position="top"
            dataTest="conversion-confirmation-modal"
        >
            <ModalTitle>
                {i18n.t('Convert to {{- visType}}', {
                    visType: visTypeDisplayNames[targetVisType],
                })}
            </ModalTitle>
            <ModalContent>
                <div className={classes.summary}>
                    {discardedDimensions.length > 0 && (
                        <ChipSection
                            heading={discardedHeading}
                            dataTest="conversion-discarded-dimensions"
                        >
                            {discardedDimensions.map((dimension) => (
                                <DimensionDisplayChip
                                    key={dimension.id}
                                    dimensionType={dimension.dimensionType}
                                    label={dimension.name}
                                    isMuted
                                />
                            ))}
                        </ChipSection>
                    )}
                    {hasDefaultedDimensions && (
                        <ChipSection
                            heading={defaultedHeading}
                            dataTest="conversion-defaulted-dimensions"
                        >
                            {defaultedDimensions.map((defaulted) => (
                                <DimensionDisplayChip
                                    key={defaulted.dimension.id}
                                    dimensionType={
                                        defaulted.dimension.dimensionType
                                    }
                                    label={getDefaultedLabel(defaulted)}
                                />
                            ))}
                        </ChipSection>
                    )}
                </div>
            </ModalContent>
            <ModalActions>
                <ButtonStrip>
                    <Button type="button" secondary onClick={onCancel}>
                        {i18n.t('Cancel')}
                    </Button>
                    <Button type="button" primary onClick={onConfirm}>
                        {hasDefaultedDimensions
                            ? i18n.t('Use defaults and convert')
                            : i18n.t('Convert')}
                    </Button>
                </ButtonStrip>
            </ModalActions>
        </Modal>
    )
}

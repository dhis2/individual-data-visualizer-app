import { AnimatedSwap } from '@components/shared/animated-swap'
import {
    AGGREGATED_VISUALIZATION_TYPES,
    INDIVIDUAL_VISUALIZATION_TYPES,
} from '@constants/visualization-types'
import { visTypeDisplayNames } from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import {
    Popper,
    Layer,
    IconChevronDown16,
    IconVisualizationLinelist16,
    IconVisualizationPivotTable16,
    IconVisualizationColumn16,
    IconVisualizationBar16,
    IconVisualizationLine16,
    IconVisualizationArea16,
} from '@dhis2/ui'
import { useAppSelector } from '@hooks'
import { getVisUiConfigVisualizationType } from '@store/vis-ui-config-slice'
import type { EventVisualizationType, VisualizationType } from '@types'
import cx from 'classnames'
import type { FC, ReactNode } from 'react'
import { useEffect, useState, useRef } from 'react'
import { ConversionConfirmationPanel } from './conversion-confirmation-panel'
import classes from './styles/visualization-type-selector.module.css'
import { useVisTypeConversion } from './use-vis-type-conversion'

const visTypeIcons: Record<VisualizationType, ReactNode> = {
    LINE_LIST: <IconVisualizationLinelist16 />,
    PIVOT_TABLE: <IconVisualizationPivotTable16 />,
}

const COMING_SOON_VIS_TYPES = [
    'COLUMN',
    'BAR',
    'LINE',
    'AREA',
] as const satisfies ReadonlyArray<EventVisualizationType>

type ComingSoonVisType = (typeof COMING_SOON_VIS_TYPES)[number]

const comingSoonVisTypeIcons: Record<ComingSoonVisType, ReactNode> = {
    COLUMN: <IconVisualizationColumn16 />,
    BAR: <IconVisualizationBar16 />,
    LINE: <IconVisualizationLine16 />,
    AREA: <IconVisualizationArea16 />,
}

type ListItemProps = {
    visType: VisualizationType
    isSelected: boolean
    hasFocus?: boolean
    onClick: () => void
}

export const ListItem: FC<ListItemProps> = ({
    visType,
    isSelected,
    hasFocus,
    onClick,
}) => {
    const buttonRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (hasFocus) {
            buttonRef.current?.focus()
        }
    }, [hasFocus])

    return (
        <button
            ref={buttonRef}
            className={cx(classes.gridItem, {
                [classes.active]: isSelected,
            })}
            onClick={onClick}
            type="button"
        >
            {visTypeIcons[visType]}
            <span className={classes.gridItemLabel}>
                {visTypeDisplayNames[visType]}
            </span>
        </button>
    )
}

const ComingSoonListItem: FC<{ visType: ComingSoonVisType }> = ({
    visType,
}) => (
    <div
        className={cx(classes.gridItem, classes.comingSoon)}
        aria-disabled="true"
    >
        <span className={classes.comingSoonBadge}>{i18n.t('Coming soon')}</span>
        {comingSoonVisTypeIcons[visType]}
        <span className={classes.gridItemLabel}>
            {visTypeDisplayNames[visType]}
        </span>
    </div>
)

type VisTypeSectionProps = {
    title: string
    visTypes: readonly VisualizationType[]
    selectedVisType: VisualizationType
    focusedVisType: VisualizationType | null
    onSelect: (visType: VisualizationType) => void
    children?: ReactNode
}

const VisTypeSection: FC<VisTypeSectionProps> = ({
    title,
    visTypes,
    selectedVisType,
    focusedVisType,
    onSelect,
    children,
}) => (
    <div>
        <div className={classes.sectionHeader}>{title}</div>
        <div className={classes.grid}>
            {visTypes.map((visType) => (
                <ListItem
                    key={visType}
                    visType={visType}
                    isSelected={visType === selectedVisType}
                    hasFocus={visType === focusedVisType}
                    onClick={() => onSelect(visType)}
                />
            ))}
            {children}
        </div>
    </div>
)

export const VisualizationTypeSelector: FC = () => {
    const visualizationType = useAppSelector(getVisUiConfigVisualizationType)
    const {
        pendingConversion,
        convertTo,
        confirmConversion,
        cancelConversion,
    } = useVisTypeConversion()

    const [listIsOpen, setListIsOpen] = useState(false)
    /* The tile to hand focus back to when a confirmation is cancelled. */
    const [focusedVisType, setFocusedVisType] =
        useState<VisualizationType | null>(null)
    const anchorRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)

    const closeList = () => {
        setListIsOpen(false)
        setFocusedVisType(null)
        cancelConversion()
    }
    const toggleList = () => (listIsOpen ? closeList() : setListIsOpen(true))

    const selectVisType = (visType: VisualizationType) => {
        setFocusedVisType(null)
        const needsConfirmation = convertTo(visType)
        if (!needsConfirmation) {
            closeList()
        }
    }

    const confirmAndClose = () => {
        confirmConversion()
        closeList()
        buttonRef.current?.focus()
    }

    const cancelAndShowTypes = () => {
        setFocusedVisType(pendingConversion?.targetVisType ?? null)
        cancelConversion()
    }

    return (
        <>
            <div ref={anchorRef}>
                <button
                    ref={buttonRef}
                    onClick={toggleList}
                    className={cx(classes.button, {
                        [classes.listIsOpen]: listIsOpen,
                    })}
                    data-test={'visualization-type-selector-button'}
                >
                    {visTypeIcons[visualizationType]}
                    <span
                        className={classes.selectedVisTypeLabel}
                        data-test="visualization-type-selector-currently-selected-text"
                    >
                        {visTypeDisplayNames[visualizationType]}
                    </span>
                    <span className={classes.chevron}>
                        <IconChevronDown16 />
                    </span>
                </button>
            </div>
            {listIsOpen && (
                <Layer onBackdropClick={closeList}>
                    <Popper reference={anchorRef} placement="bottom-start">
                        <div
                            className={classes.container}
                            data-test="visualization-type-selector-list"
                        >
                            <AnimatedSwap
                                viewKey={
                                    pendingConversion ? 'confirmation' : 'types'
                                }
                                direction={
                                    pendingConversion ? 'forward' : 'back'
                                }
                            >
                                {pendingConversion ? (
                                    <div className={classes.confirmation}>
                                        <ConversionConfirmationPanel
                                            targetVisType={
                                                pendingConversion.targetVisType
                                            }
                                            discardedDimensions={
                                                pendingConversion.discardedDimensions
                                            }
                                            defaultedDimensions={
                                                pendingConversion.defaultedDimensions
                                            }
                                            onConfirm={confirmAndClose}
                                            onCancel={cancelAndShowTypes}
                                        />
                                    </div>
                                ) : (
                                    <div className={classes.sections}>
                                        <VisTypeSection
                                            title={i18n.t(
                                                'Individual data view'
                                            )}
                                            visTypes={
                                                INDIVIDUAL_VISUALIZATION_TYPES
                                            }
                                            selectedVisType={visualizationType}
                                            focusedVisType={focusedVisType}
                                            onSelect={selectVisType}
                                        />
                                        <VisTypeSection
                                            title={i18n.t('Aggregated view')}
                                            visTypes={
                                                AGGREGATED_VISUALIZATION_TYPES
                                            }
                                            selectedVisType={visualizationType}
                                            focusedVisType={focusedVisType}
                                            onSelect={selectVisType}
                                        >
                                            {COMING_SOON_VIS_TYPES.map(
                                                (visType) => (
                                                    <ComingSoonListItem
                                                        key={visType}
                                                        visType={visType}
                                                    />
                                                )
                                            )}
                                        </VisTypeSection>
                                    </div>
                                )}
                            </AnimatedSwap>
                        </div>
                    </Popper>
                </Layer>
            )}
        </>
    )
}

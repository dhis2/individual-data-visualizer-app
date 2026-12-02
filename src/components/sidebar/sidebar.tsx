import i18n from '@dhis2/d2-i18n'
import { useAppSelector, useMetadataItem } from '@hooks'
import {
    isDataSourceProgramWithRegistration,
    isDataSourceProgramWithoutRegistration,
    isDataSourceTrackedEntityType,
} from '@modules/data-source'
import { getDataSourceId } from '@store/dimensions-selection-slice'
import { getUiSidebarVisible } from '@store/ui-slice'
import cx from 'classnames'
import { type UIEvent, useState, type FC } from 'react'
import { CardMetadata } from './card-metadata'
import { CardOther } from './card-other'
import { CardsProgramWithRegistration } from './cards-program-with-registration/cards-program-with-registration'
import { CardsProgramWithoutRegistration } from './cards-program-without-registration/cards-program-without-registration'
import { CardsTrackedEntityType } from './cards-tracked-entity-type/cards-tracked-entity-type'
import { CrossTetNotice } from './cross-tet-notice'
import { DataSourceSelect } from './data-source-select/data-source-select'
import { FilterDropdownButton } from './filter-dropdown-button'
import { SidebarEmptyState } from './sidebar-empty-state'
import classes from './styles/sidebar.module.css'
import { ToggleCollapseAllButton } from './toggle-collapse-all-button'
import { UnifiedSearchInput } from './unified-search-input'
import { useResizableSidebar } from './use-resizable-sidebar'

export const Sidebar: FC = () => {
    const isSidebarVisible = useAppSelector(getUiSidebarVisible)
    const dataSourceId = useAppSelector(getDataSourceId)
    const dataSourceMetadataItem = useMetadataItem(dataSourceId)
    const [isScrolled, setIsScrolled] = useState(false)
    const handleScroll = (event: UIEvent<HTMLDivElement>) => {
        const target = event.currentTarget
        setIsScrolled(target.scrollTop > 0)
    }

    const { isDragging, width, minWidth, maxWidth, eventHandlers } =
        useResizableSidebar()

    return (
        <div
            className={cx(classes.container, {
                [classes.hidden]: !isSidebarVisible,
            })}
            style={{ inlineSize: width }}
        >
            <DataSourceSelect />
            <div
                className={cx(classes.resizeHandle, {
                    [classes.active]: isDragging,
                })}
                role="separator"
                tabIndex={0}
                aria-orientation="vertical"
                aria-label={i18n.t('Resize dimensions sidebar')}
                aria-valuenow={width}
                aria-valuemin={minWidth}
                aria-valuemax={maxWidth}
                {...eventHandlers}
            />
            {!dataSourceId && <SidebarEmptyState />}
            {!!dataSourceMetadataItem && (
                <>
                    <div
                        className={cx(classes.searchRow, {
                            [classes.scrolled]: isScrolled,
                        })}
                    >
                        <UnifiedSearchInput />
                        {isDataSourceProgramWithRegistration(
                            dataSourceMetadataItem
                        ) && <FilterDropdownButton />}
                        <ToggleCollapseAllButton />
                    </div>
                    <div
                        onScroll={handleScroll}
                        className={classes.dimensionCardsContainer}
                        data-dnd-auto-scroll="disabled"
                    >
                        <CrossTetNotice />
                        {isDataSourceProgramWithRegistration(
                            dataSourceMetadataItem
                        ) && (
                            <CardsProgramWithRegistration
                                key={dataSourceMetadataItem.id}
                                program={dataSourceMetadataItem}
                            />
                        )}
                        {isDataSourceProgramWithoutRegistration(
                            dataSourceMetadataItem
                        ) && (
                            <CardsProgramWithoutRegistration
                                key={dataSourceMetadataItem.id}
                                program={dataSourceMetadataItem}
                            />
                        )}
                        {isDataSourceTrackedEntityType(
                            dataSourceMetadataItem
                        ) && (
                            <CardsTrackedEntityType
                                key={dataSourceMetadataItem.id}
                                trackedEntityType={dataSourceMetadataItem}
                            />
                        )}
                        <CardMetadata />
                        <CardOther />
                    </div>
                </>
            )}
        </div>
    )
}

import type { EngineError } from '@api/parse-engine-error'
import { SkeletonChip } from '@components/shared/skeleton-chip'
import { DraggableDimensionItem } from '@components/sidebar/dimension-item'
import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import i18n from '@dhis2/d2-i18n'
import { CircularLoader, IconErrorFilled16 } from '@dhis2/ui'
import { useAppDispatch } from '@hooks'
import { expandDimensionCardForSearchMatch } from '@store/dimensions-selection-slice'
import type { DimensionCardKey, Program, ProgramStage } from '@types'
import cx from 'classnames'
import { useEffect, type FC, type ReactNode } from 'react'
import {
    DisabledListTooltip,
    type ListAnchorProps,
} from './disabled-list-tooltip'
import classes from './styles/dimension-list.module.css'

type DimensionListContentProps = UseDimensionListResult & {
    program?: Program
    programStage?: ProgramStage
    disabled?: boolean
}

type DimensionListProps = Omit<DimensionListContentProps, 'disabled'> & {
    dimensionCardKey: DimensionCardKey
    dimensionSubsectionKey?: string
    disabledMessage?: string
}

const ErrorListItem: FC<{ error: EngineError; isEmptyList: boolean }> = ({
    error,
    isEmptyList,
}) => (
    <li
        data-test="dimension-list-error-list-item"
        className={cx(classes.error, { [classes.emptyListError]: isEmptyList })}
    >
        <p>
            <IconErrorFilled16 />
            {isEmptyList
                ? i18n.t(
                      'There was a problem and this data could not be loaded'
                  )
                : i18n.t('There was problem loading more data')}
        </p>
        {error?.errorCode && <p>{error.errorCode}</p>}
    </li>
)

const SKELETON_ID_PREFIX = 'dimension-list-skeleton-list-item'
const createArrayOfSkeletonIds = (length: number) =>
    Array.from({ length }).map(
        (_, index) => `${SKELETON_ID_PREFIX}-${index + 1}`
    )
const LoaderSkeleton: FC<{ count?: number }> = ({ count = 5 }) =>
    createArrayOfSkeletonIds(count).map((id) => (
        <li key={id} data-test={SKELETON_ID_PREFIX}>
            <SkeletonChip width="100%" />
        </li>
    ))

const DimensionListContent: FC<DimensionListContentProps> = ({
    dimensions,
    isLoading,
    isDisabledByFilter,
    isFetchingMore,
    error,
    hasMore,
    hasNoData,
    loadMore,
    program,
    programStage,
    disabled,
}) => {
    if (isLoading) {
        return <LoaderSkeleton />
    }

    if (!error && (isDisabledByFilter || dimensions.length === 0)) {
        return (
            <li
                data-test="dimension-list-empty-list-item"
                className={classes.noResults}
            >
                {hasNoData && !isDisabledByFilter
                    ? i18n.t('No data found')
                    : i18n.t('No results')}
            </li>
        )
    }

    return (
        <>
            {dimensions.map((dimension) => (
                <li key={dimension.id} data-test="dimension-list-item">
                    <DraggableDimensionItem
                        dimension={dimension}
                        program={program}
                        programStage={programStage}
                        disabled={disabled}
                    />
                </li>
            ))}
            {error && (
                <ErrorListItem
                    error={error}
                    isEmptyList={dimensions.length === 0}
                />
            )}
            {hasMore && !isFetchingMore && !error && (
                <li
                    className={classes.loadMore}
                    data-test="dimension-list-load-more-list-item"
                >
                    <button
                        data-test="dimension-list-load-more-button"
                        onClick={loadMore}
                    >
                        {i18n.t('Load more')}
                    </button>
                </li>
            )}
            {isFetchingMore && (
                <li
                    className={classes.loadingMore}
                    data-test="dimension-list-loading-more-list-item"
                >
                    <CircularLoader extrasmall />
                    <span>{i18n.t('Loading more...')}</span>
                </li>
            )}
        </>
    )
}

const List: FC<{ anchorProps?: ListAnchorProps; children: ReactNode }> = ({
    anchorProps,
    children,
}) => (
    <ul className={classes.list} data-test="dimension-list" {...anchorProps}>
        {children}
    </ul>
)

const ListWithConditionalTooltip: FC<{
    tooltipMessage?: string
    children: ReactNode
}> = ({ tooltipMessage, children }) =>
    tooltipMessage ? (
        <DisabledListTooltip message={tooltipMessage}>
            {(anchorProps) => <List anchorProps={anchorProps}>{children}</List>}
        </DisabledListTooltip>
    ) : (
        <List>{children}</List>
    )

export const DimensionList: FC<DimensionListProps> = ({
    dimensionCardKey,
    dimensionSubsectionKey,
    disabledMessage,
    ...contentProps
}) => {
    const dispatch = useAppDispatch()
    const { dimensions, resolvedSearchTerm } = contentProps
    const hasSearchMatches = resolvedSearchTerm !== '' && dimensions.length > 0

    /* A search opens the collapsed card (and subsection) holding its matches,
     * but never collapses one. */
    useEffect(() => {
        if (hasSearchMatches) {
            dispatch(
                expandDimensionCardForSearchMatch({
                    cardKey: dimensionCardKey,
                    subsectionKey: dimensionSubsectionKey,
                })
            )
        }
    }, [
        hasSearchMatches,
        resolvedSearchTerm,
        dimensionCardKey,
        dimensionSubsectionKey,
        dispatch,
    ])

    const tooltipMessage = dimensions.length > 0 ? disabledMessage : undefined

    return (
        <ListWithConditionalTooltip tooltipMessage={tooltipMessage}>
            <DimensionListContent
                {...contentProps}
                disabled={Boolean(disabledMessage)}
            />
        </ListWithConditionalTooltip>
    )
}

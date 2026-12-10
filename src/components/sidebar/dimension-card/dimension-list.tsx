import type { EngineError } from '@api/parse-engine-error'
import { SkeletonChip } from '@components/shared/skeleton-chip'
import { DraggableDimensionItem } from '@components/sidebar/dimension-item'
import type { UseDimensionListResult } from '@components/sidebar/use-dimension-list'
import i18n from '@dhis2/d2-i18n'
import { CircularLoader, IconErrorFilled16 } from '@dhis2/ui'
import { useAppDispatch } from '@hooks'
import {
    expandDimensionCardForSearchMatch,
    removeDimensionListResults,
    setDimensionListResults,
} from '@store/dimensions-selection-slice'
import type { DimensionCardKey, Program, ProgramStage } from '@types'
import cx from 'classnames'
import { useEffect, type FC } from 'react'
import classes from './styles/dimension-list.module.css'

type DimensionListContentProps = UseDimensionListResult & {
    program?: Program
    programStage?: ProgramStage
}

type DimensionListProps = DimensionListContentProps & {
    dimensionCardKey: DimensionCardKey
    dimensionSubsectionKey?: string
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
}) => {
    if (isLoading) {
        return <LoaderSkeleton />
    }

    if (!error && (isDisabledByFilter || dimensions.length === 0)) {
        return (
            <li
                data-test="dimension-list-empty-list-item"
                className={hasNoData ? classes.noData : classes.noResults}
            >
                {hasNoData ? i18n.t('No data found') : i18n.t('No results')}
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

export const DimensionList: FC<DimensionListProps> = ({
    dimensionCardKey,
    dimensionSubsectionKey,
    ...contentProps
}) => {
    const dispatch = useAppDispatch()
    const { dimensions, isSettled, resolvedSearchTerm, resolvedFilter } =
        contentProps
    const listId = dimensionSubsectionKey ?? dimensionCardKey
    const hasResults = dimensions.length > 0
    const isNarrowed = resolvedSearchTerm !== '' || resolvedFilter !== null
    const hasMatches = isSettled && isNarrowed && hasResults

    useEffect(() => {
        dispatch(
            setDimensionListResults({
                cardKey: dimensionCardKey,
                listId,
                results: isSettled
                    ? {
                          searchTerm: resolvedSearchTerm,
                          filter: resolvedFilter,
                          hasResults,
                      }
                    : null,
            })
        )
    }, [
        dispatch,
        dimensionCardKey,
        listId,
        isSettled,
        resolvedSearchTerm,
        resolvedFilter,
        hasResults,
    ])
    useEffect(
        () => () => {
            dispatch(
                removeDimensionListResults({
                    cardKey: dimensionCardKey,
                    listId,
                })
            )
        },
        [dispatch, dimensionCardKey, listId]
    )

    /* A search or filter opens the collapsed card (and subsection) holding
     * its matches, but never collapses one. */
    useEffect(() => {
        if (hasMatches) {
            dispatch(
                expandDimensionCardForSearchMatch({
                    cardKey: dimensionCardKey,
                    subsectionKey: dimensionSubsectionKey,
                })
            )
        }
    }, [
        hasMatches,
        resolvedSearchTerm,
        resolvedFilter,
        dimensionCardKey,
        dimensionSubsectionKey,
        dispatch,
    ])

    return (
        <ul className={classes.list} data-test="dimension-list">
            <DimensionListContent {...contentProps} />
        </ul>
    )
}

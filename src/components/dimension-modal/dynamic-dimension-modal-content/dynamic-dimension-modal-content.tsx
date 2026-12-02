import { ShowAllFilterRadio } from '@components/dimension-modal/show-all-filter-radio/show-all-filter-radio'
import { useItemsFilterRadioMode } from '@components/dimension-modal/show-all-filter-radio/use-items-filter-radio-mode'
import {
    TRANSFER_HEIGHT,
    TRANSFER_OPTIONS_WIDTH,
    TRANSFER_SELECTED_WIDTH,
} from '@components/dimension-modal/transfer/transfer'
import { TransferEmptySelection } from '@components/dimension-modal/transfer/transfer-empty-selection'
import { TransferLeftHeader } from '@components/dimension-modal/transfer/transfer-left-header'
import { TransferRightHeader } from '@components/dimension-modal/transfer/transfer-right-header'
import { TransferSourceEmptyPlaceholder } from '@components/dimension-modal/transfer/transfer-source-empty-placeholder'
import { useInfiniteTransferOptions } from '@components/dimension-modal/transfer/use-infinite-transfer-options'
import { Transfer, TransferOption } from '@dhis2/ui'
import {
    useAddMetadata,
    useAppDispatch,
    useAppSelector,
    useMetadataItems,
} from '@hooks'
import {
    getVisUiConfigPlainItemIdsByDimension,
    setVisUiConfigItemsByDimension,
} from '@store/vis-ui-config-slice.js'
import type { DimensionMetadataItem } from '@types'
import { useMemo, type FC } from 'react'
import { dimensionsApi, type FetchResult } from './dimensions-api'
import classes from './styles/dynamic-dimension-modal-content.module.css'

type DynamicDimensionModalContentProps = {
    dimension: DimensionMetadataItem
}

export const DynamicDimensionModalContent: FC<
    DynamicDimensionModalContentProps
> = ({ dimension }) => {
    const dispatch = useAppDispatch()
    const addMetadata = useAddMetadata()
    const dataTest = `dynamic-dimension-${dimension.id}`
    const { mode, onModeChange } = useItemsFilterRadioMode(dimension)
    const selectedIds = useAppSelector((state) =>
        getVisUiConfigPlainItemIdsByDimension(state, dimension?.id)
    )
    const selectedIdsMetadata = useMetadataItems(selectedIds)
    const selectedOptionsLookup = useMemo(
        () =>
            selectedIds.reduce<
                Record<string, { value: string; label: string }>
            >((lookupMap, id) => {
                const metadata = selectedIdsMetadata[id]

                lookupMap[id] = {
                    value: id,
                    label: metadata.name,
                }

                return lookupMap
            }, {}),
        [selectedIds, selectedIdsMetadata]
    )
    const [fetchOptionsFn, queryState] =
        dimensionsApi.useLazyFetchItemsByDimensionQuery()
    const {
        data: rawData,
        isLoading,
        isFetching,
        searchTerm,
        setSearchTerm,
        onEndReached,
    } = useInfiniteTransferOptions(
        dimension.dimensionId,
        fetchOptionsFn,
        queryState
    )

    const data = rawData as FetchResult['items']

    const updateDynamicDimensionItems = ({
        selected,
    }: {
        selected: string[]
    }) => {
        /* The list holds only the current search result: items selected
         * earlier may be missing from it, but are named in the metadata store
         * already. */
        const selectedListItems = data.filter((item) =>
            selected.includes(item.id)
        )

        addMetadata(
            Object.fromEntries(selectedListItems.map((item) => [item.id, item]))
        )

        dispatch(
            setVisUiConfigItemsByDimension({
                dimensionId: dimension.id,
                itemIds: selected,
            })
        )
    }

    const transferOptions = useMemo(
        () => data.map(({ id, name }) => ({ value: id, label: name })),
        [data]
    )

    return (
        <ShowAllFilterRadio
            mode={mode}
            onModeChange={onModeChange}
            dataTest={`${dataTest}-filter-radio`}
        >
            <div className={classes.mainSection}>
                <Transfer
                    onChange={updateDynamicDimensionItems}
                    selected={selectedIds}
                    selectedOptionsLookup={selectedOptionsLookup}
                    options={transferOptions}
                    loading={isLoading || isFetching}
                    loadingPicked={isLoading}
                    sourceEmptyPlaceholder={
                        <TransferSourceEmptyPlaceholder
                            loading={isLoading}
                            searchTerm={searchTerm}
                            options={transferOptions}
                            dataTest={`${dataTest}-empty-source`}
                        />
                    }
                    onEndReached={onEndReached}
                    leftHeader={
                        <TransferLeftHeader
                            searchTerm={searchTerm}
                            setSearchTerm={(value) =>
                                setSearchTerm(value ?? '')
                            }
                            dataTest={`${dataTest}-left-header`}
                        />
                    }
                    height={TRANSFER_HEIGHT}
                    optionsWidth={TRANSFER_OPTIONS_WIDTH}
                    selectedWidth={TRANSFER_SELECTED_WIDTH}
                    selectedEmptyComponent={<TransferEmptySelection />}
                    rightHeader={<TransferRightHeader />}
                    renderOption={(props) => (
                        <TransferOption
                            {...props}
                            dataTest={`${dataTest}-transfer-option`}
                        />
                    )}
                    dataTest={`${dataTest}-transfer`}
                />
            </div>
        </ShowAllFilterRadio>
    )
}

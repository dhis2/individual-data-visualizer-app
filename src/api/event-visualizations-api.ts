import { api } from '@api/api'
import type { BaseQueryApiWithExtraArg } from '@api/custom-base-query'
import { parseEngineError } from '@api/parse-engine-error'
import { preparePayloadForSave } from '@dhis2/analytics'
import { parseCondition } from '@modules/conditions'
import {
    dimensionFields,
    getDimensionMetadataFields,
    getAggregatableDimensionFields,
    getProgramFields,
    getTrackedEntityTypeFields,
    programStageFields,
} from '@modules/query'
import { normalizeApiSavedVisualization } from '@modules/visualization/normalize-legacy'
import { getSaveableVisualization } from '@modules/visualization/save'
import type {
    ApiSavedVisualization,
    CurrentUser,
    SavedVisualization,
    MutationResult,
    VisualizationDisplayTexts,
    VisualizationNameDescription,
    CurrentVisualization,
    DataEngine,
    MetadataInputMap,
} from '@types'

type RenameVisualizationArgs = {
    visualization: SavedVisualization
    name?: string
    description?: string
}

export const getVisualizationQueryFields = (
    displayNameProp: CurrentUser['settings']['displayNameProperty']
): string[] => [
    '*',
    `columns[${dimensionFields}]`,
    `rows[${dimensionFields}]`,
    `filters[${dimensionFields}]`,
    'value[id,programStage[id]]',
    `dataElementValueDimension[${getAggregatableDimensionFields(displayNameProp)}]`,
    `attributeValueDimension[${getAggregatableDimensionFields(displayNameProp)}]`,
    `program[${getProgramFields(displayNameProp)}]`,
    `programStage[${programStageFields}]`,
    `programDimensions[${getProgramFields(displayNameProp)}]`,
    'access',
    'href',
    ...getDimensionMetadataFields(displayNameProp),
    'legend[set[id,displayName],strategy,style,showKey]',
    `trackedEntityType[${getTrackedEntityTypeFields(displayNameProp)}]`,
    '!interpretations',
    '!userGroupAccesses',
    '!publicAccess',
    '!displayDescription',
    '!rewindRelativePeriods',
    '!userOrganisationUnit',
    '!userOrganisationUnitChildren',
    '!userOrganisationUnitGrandChildren',
    '!externalAccess',
    '!relativePeriods',
    '!columnDimensions',
    '!rowDimensions',
    '!filterDimensions',
    '!organisationUnitGroups',
    '!itemOrganisationUnitGroups',
    '!indicators',
    '!dataElements',
    '!dataElementOperands',
    '!dataElementGroups',
    '!dataSets',
    '!periods',
    '!organisationUnitLevels',
    '!organisationUnits',
    '!user',
]

const fetchEventVisualization = async (
    engine: DataEngine,
    id: string,
    displayNameProperty: CurrentUser['settings']['displayNameProperty']
): Promise<SavedVisualization> => {
    const data = await engine.query({
        eventVisualization: {
            resource: 'eventVisualizations',
            id,
            params: {
                fields: getVisualizationQueryFields(displayNameProperty),
            },
        },
    })

    return normalizeApiSavedVisualization(
        data.eventVisualization as ApiSavedVisualization
    )
}

export const eventVisualizationsApi = api.injectEndpoints({
    endpoints: (builder) => ({
        getVisualization: builder.query<SavedVisualization, string>({
            async queryFn(id, apiArg: BaseQueryApiWithExtraArg) {
                const { appCachedData, engine, metadataStore } = apiArg.extra

                const displayNameProperty =
                    appCachedData.currentUser.settings.displayNameProperty

                try {
                    const visualization = await fetchEventVisualization(
                        engine,
                        id,
                        displayNameProperty
                    )

                    metadataStore.setVisualizationMetadata(visualization)

                    const optionSetsMetadata: MetadataInputMap = {}
                    const legendSetsMetadata: MetadataInputMap = {}

                    const dimensions = [
                        ...(visualization.columns || []),
                        ...(visualization.rows || []),
                        ...(visualization.filters || []),
                    ]

                    for (const dimension of dimensions) {
                        if (dimension?.optionSet?.id) {
                            const optionSetId = dimension.optionSet.id

                            optionSetsMetadata[optionSetId] = {
                                ...dimension.optionSet,
                                options: [],
                            }

                            if (dimension.filter?.startsWith('IN')) {
                                const conditions = parseCondition(
                                    dimension.filter
                                )

                                if (!conditions) {
                                    throw new Error(
                                        `Could not parse dimension filter "${dimension.filter}"`
                                    )
                                }

                                const optionsData = (await engine.query({
                                    options: {
                                        resource: 'options',
                                        params: {
                                            // options have no shortName, so the name always comes from displayName
                                            fields: `id,code,displayName~rename(name)`,
                                            filter: [
                                                `optionSet.id:eq:${optionSetId}`,
                                                `code:in:[${conditions.join(
                                                    ','
                                                )}]`,
                                            ],
                                            paging: false,
                                        },
                                    },
                                })) as {
                                    options?: {
                                        options: {
                                            id: string
                                            code: string
                                            name: string
                                        }[]
                                    }
                                }

                                const options = optionsData?.options?.options

                                if (Array.isArray(options) && options.length) {
                                    metadataStore.addMetadata(options)

                                    // update options in the optionSet metadata used for the lookup of the correct
                                    // name from code (options for different option sets have the same code)
                                    optionSetsMetadata[optionSetId].options =
                                        options
                                }
                            }
                        }

                        // This is to ensure that we have the required metadata to display the selected legendSet and legends in the conditions modal
                        // (NumericCondition component)
                        if (dimension.legendSet?.id) {
                            const legendSetId = dimension.legendSet.id

                            legendSetsMetadata[legendSetId] = {
                                ...dimension.legendSet,
                                legends: [],
                            }

                            if (dimension.filter?.startsWith('IN')) {
                                const conditions = parseCondition(
                                    dimension.filter
                                )

                                if (!conditions) {
                                    throw new Error(
                                        `Could not parse dimension filter "${dimension.filter}"`
                                    )
                                }

                                const legendsData = (await engine.query({
                                    legends: {
                                        resource: `legendSets/${legendSetId}/legends/gist`,
                                        params: {
                                            // legends have no shortName, so the name always comes from displayName
                                            fields: `id,displayName~rename(name)`,
                                            filter: `id:in:[${conditions.join(
                                                ','
                                            )}]`,
                                            headless: true,
                                            pageSize: 1000,
                                        },
                                    },
                                })) as {
                                    legends?: { id: string; name: string }[]
                                }

                                const legends = legendsData?.legends

                                if (Array.isArray(legends) && legends.length) {
                                    metadataStore.addMetadata(legends)

                                    legendSetsMetadata[legendSetId].legends =
                                        legends
                                }
                            }
                        }
                    }

                    if (Object.keys(optionSetsMetadata).length) {
                        metadataStore.addMetadata(optionSetsMetadata)
                    }

                    if (Object.keys(legendSetsMetadata).length) {
                        metadataStore.addMetadata(legendSetsMetadata)
                    }

                    return { data: visualization }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),

        createVisualization: builder.mutation<string, CurrentVisualization>({
            async queryFn(currentVis, apiArg: BaseQueryApiWithExtraArg) {
                const { engine } = apiArg.extra

                try {
                    const createVisualizationResult = (await engine.mutate({
                        resource: 'eventVisualizations',
                        type: 'create',
                        data: currentVis,
                        params: {
                            skipTranslation: true,
                            skipSharing: true,
                        },
                    })) as MutationResult

                    const uid = createVisualizationResult?.response?.uid

                    if (typeof uid !== 'string') {
                        throw new Error('Missing uid in create response')
                    }

                    return { data: uid }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),

        /* A fresh copy without the metadata store side effects of
         * getVisualization, for updates that must not change anything else. */
        getVisualizationForUpdate: builder.query<SavedVisualization, string>({
            async queryFn(id, apiArg: BaseQueryApiWithExtraArg) {
                const { appCachedData, engine } = apiArg.extra

                try {
                    return {
                        data: await fetchEventVisualization(
                            engine,
                            id,
                            appCachedData.currentUser.settings
                                .displayNameProperty
                        ),
                    }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),

        getVisualizationDisplayTexts: builder.query<
            VisualizationDisplayTexts,
            string
        >({
            async queryFn(id, apiArg: BaseQueryApiWithExtraArg) {
                const { engine } = apiArg.extra

                try {
                    const result = await engine.query({
                        eventVisualization: {
                            resource: 'eventVisualizations',
                            id,
                            params: {
                                fields: 'displayName,displayDescription,displayTitle,displaySubtitle',
                            },
                        },
                    })

                    return {
                        data: result.eventVisualization as VisualizationDisplayTexts,
                    }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),

        // The whole visualization is sent, because a partial update (PATCH) is not supported on the api
        renameVisualization: builder.mutation<
            VisualizationNameDescription,
            RenameVisualizationArgs
        >({
            async queryFn(
                { visualization, ...args },
                apiArg: BaseQueryApiWithExtraArg
            ) {
                const { engine } = apiArg.extra

                try {
                    const updateVisualizationResult = (await engine.mutate({
                        resource: 'eventVisualizations',
                        type: 'update',
                        id: visualization.id,
                        data: {
                            // prepare the visualization payload with the new name/description
                            ...preparePayloadForSave({
                                visualization:
                                    getSaveableVisualization(visualization),
                                name: args.name,
                                description: args.description,
                            }),
                        },
                        params: {
                            skipTranslation: true,
                            skipSharing: true,
                        },
                    })) as MutationResult

                    // TODO: read mutationData.httpStatusCode instead and throw if not 200?!
                    const uid = updateVisualizationResult?.response?.uid

                    if (typeof uid !== 'string') {
                        throw new Error('Missing uid in update response')
                    }

                    // fetch the visualization name,displayName,description,displayDescription
                    const fetchNameDescriptionResult = await engine.query({
                        eventVisualization: {
                            resource: 'eventVisualizations',
                            id: visualization.id,
                            params: {
                                fields: 'name,displayName,description,displayDescription',
                            },
                        },
                    })

                    return {
                        data: fetchNameDescriptionResult.eventVisualization as VisualizationNameDescription,
                    }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),

        updateVisualization: builder.mutation<string, SavedVisualization>({
            async queryFn(visualization, apiArg: BaseQueryApiWithExtraArg) {
                const { engine } = apiArg.extra

                try {
                    if (!visualization.id) {
                        throw new Error('Missing id in updateVisualization')
                    }

                    const fetchSubscribersResult = await engine.query({
                        eventVisualization: {
                            resource: 'eventVisualizations',
                            id: visualization.id,
                            params: {
                                fields: 'subscribers',
                            },
                        },
                    })

                    const { subscribers } =
                        fetchSubscribersResult.eventVisualization as {
                            subscribers: SavedVisualization['subscribers']
                        }

                    const updateVisualizationResult = (await engine.mutate({
                        resource: 'eventVisualizations',
                        type: 'update',
                        id: visualization.id,
                        data: {
                            ...visualization,
                            subscribers,
                        },
                        params: {
                            skipTranslation: true,
                            skipSharing: true,
                        },
                    })) as MutationResult

                    const uid = updateVisualizationResult?.response?.uid

                    if (typeof uid !== 'string') {
                        throw new Error('Missing uid in update response')
                    }

                    return { data: uid }
                } catch (error) {
                    return { error: parseEngineError(error) }
                }
            },
        }),
    }),
})

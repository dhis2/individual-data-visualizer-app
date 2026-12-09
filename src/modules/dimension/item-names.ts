import { ouIdHelper } from '@dhis2/analytics'
import i18n from '@dhis2/d2-i18n'
import { getStartEndDateFormatter, isStartEndDate } from '@modules/utils/dates'
import type { MetadataItem } from '@types'

type ItemMetadataItems = Record<string, MetadataItem | undefined>

export const getItemMetadataIds = (itemIds: string[]): string[] =>
    Array.from(
        new Set(
            itemIds.map((id) =>
                ouIdHelper.hasLevelPrefix(id) || ouIdHelper.hasGroupPrefix(id)
                    ? ouIdHelper.removePrefix(id)
                    : id
            )
        )
    )

/* Org unit levels and groups are collapsed into one "Levels: a, b" entry each,
 * rather than listed alongside the individually selected org units. */
export const getItemDisplayNames = ({
    itemIds,
    metadataItems,
    locale,
}: {
    itemIds: string[]
    metadataItems: ItemMetadataItems
    locale: string
}): string[] => {
    const formatStartEndDate = getStartEndDateFormatter(locale)
    const listFormatter = new Intl.ListFormat(locale, { style: 'narrow' })
    const getNameList = (ids: string[], label: string) =>
        i18n.t('{{- label}}: {{- value}}', {
            label,
            value: listFormatter.format(
                ids.map((id) => metadataItems[id]?.name ?? id)
            ),
            nsSeparator: '^^',
        })
    const levelIds: string[] = []
    const groupIds: string[] = []
    const displayNames: string[] = []

    for (const id of itemIds) {
        if (ouIdHelper.hasLevelPrefix(id)) {
            levelIds.push(ouIdHelper.removePrefix(id))
        } else if (ouIdHelper.hasGroupPrefix(id)) {
            groupIds.push(ouIdHelper.removePrefix(id))
        } else {
            displayNames.push(
                isStartEndDate(id)
                    ? formatStartEndDate(id)
                    : (metadataItems[id]?.name ?? id)
            )
        }
    }

    if (levelIds.length > 0) {
        displayNames.push(getNameList(levelIds, i18n.t('Levels')))
    }
    if (groupIds.length > 0) {
        displayNames.push(getNameList(groupIds, i18n.t('Groups')))
    }

    return displayNames
}

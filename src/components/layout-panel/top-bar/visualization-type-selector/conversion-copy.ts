import i18n from '@dhis2/d2-i18n'
import type { ConfirmableVisType } from './use-vis-type-conversion'

type ConversionCopy = {
    getTitle: () => string
    getDiscardedDimensionsLabel: (count: number) => string
}

export const conversionCopy: Record<ConfirmableVisType, ConversionCopy> = {
    PIVOT_TABLE: {
        getTitle: () => i18n.t('Convert to pivot table'),
        getDiscardedDimensionsLabel: (count) =>
            i18n.t(
                '{{count}} dimension not supported in pivot tables will be removed',
                {
                    count,
                    defaultValue:
                        '{{count}} dimension not supported in pivot tables will be removed',
                    defaultValue_plural:
                        '{{count}} dimensions not supported in pivot tables will be removed',
                }
            ),
    },
}

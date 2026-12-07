import type { DimensionId, DimensionType } from '@types'
import { asStringLiteralSubsetArray } from './as-string-literal-subset-array'

export const PROGRAM_DIMENSION_TYPES =
    asStringLiteralSubsetArray<DimensionType>()([
        'DATA_ELEMENT',
        'CATEGORY',
        'CATEGORY_OPTION_GROUP_SET',
        'PROGRAM_ATTRIBUTE',
        'PROGRAM_INDICATOR',
    ] as const)

export const STAGE_DIMENSION_TYPES =
    asStringLiteralSubsetArray<DimensionType>()([
        'DATA_ELEMENT',
        'CATEGORY',
        'CATEGORY_OPTION_GROUP_SET',
    ] as const)

export const STAGE_FIXED_DIMENSION_TYPES =
    asStringLiteralSubsetArray<DimensionType>()([
        'ORGANISATION_UNIT',
        'STATUS',
        'PERIOD',
    ] as const)

export const DIMENSION_IDS = [
    'completed',
    'created',
    'createdBy',
    'enrollmentDate',
    'enrollmentOu',
    'eventDate',
    'eventStatus',
    'incidentDate',
    'lastUpdated',
    'lastUpdatedBy',
    'ou',
    'programStatus',
    'scheduledDate',
] as const

export const DIMENSION_ID_ORGUNIT: DimensionId = 'ou'

export const TIME_DIMENSION_IDS = [
    'completed',
    'created',
    'enrollmentDate',
    'eventDate',
    'incidentDate',
    'lastUpdated',
    'scheduledDate',
] as const

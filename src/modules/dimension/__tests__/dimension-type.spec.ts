import { STAGE_FIXED_DIMENSION_TYPES } from '@constants/dimensions'
import type { DimensionType, Program, ProgramStage } from '@types'
import { describe, it, expect } from 'vitest'
import { isStageDimensionType } from '../dimension-type'
import { getStageFixedDimensions } from '../fixed'

describe('isStageDimensionType', () => {
    it.each<DimensionType>([
        'DATA_ELEMENT',
        'CATEGORY',
        'CATEGORY_OPTION_GROUP_SET',
        'ORGANISATION_UNIT',
        'STATUS',
        'PERIOD',
    ])('is true for %s', (dimensionType) => {
        expect(isStageDimensionType(dimensionType)).toBe(true)
    })

    it.each<DimensionType>([
        'PROGRAM_INDICATOR',
        'PROGRAM_ATTRIBUTE',
        'ORGANISATION_UNIT_GROUP_SET',
        'USER',
    ])('is false for %s', (dimensionType) => {
        expect(isStageDimensionType(dimensionType)).toBe(false)
    })

    it('covers the type of every fixed stage dimension', () => {
        const program = {
            id: 'program-1',
            name: 'Program',
            programType: 'WITHOUT_REGISTRATION',
        } as Program
        const programStage = {
            id: 'stage-1',
            name: 'Stage',
            program: { id: 'program-1' },
        } as ProgramStage

        const fixedTypes = getStageFixedDimensions(program, programStage).map(
            (dimension) => dimension.dimensionType
        )

        expect(new Set(fixedTypes)).toEqual(
            new Set(STAGE_FIXED_DIMENSION_TYPES)
        )
    })
})

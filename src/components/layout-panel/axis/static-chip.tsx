import type { DimensionType } from '@types'
import type { FC } from 'react'
import { ChipBase } from './chip-base'
import { ChipContainer, ChipContent } from './chip-container'

type StaticChipProps = {
    dimensionType: DimensionType
    dimensionName: string
    isMuted?: boolean
}

export const StaticChip: FC<StaticChipProps> = ({
    dimensionType,
    dimensionName,
    isMuted,
}) => (
    <ChipContainer isStatic isEmpty={isMuted} data-test="static-dimension-chip">
        <ChipContent>
            <ChipBase
                dimensionType={dimensionType}
                dimensionName={dimensionName}
                itemsText=""
                isEmpty={isMuted}
            />
        </ChipContent>
    </ChipContainer>
)

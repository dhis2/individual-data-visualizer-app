import { DimensionTypeIcon } from '@components/shared/dimension-type-icon'
import type { DimensionType } from '@types'
import cx from 'classnames'
import type { FC } from 'react'
import classes from './styles/dimension-display-chip.module.css'

type DimensionDisplayChipProps = {
    dimensionType: DimensionType
    label: string
    isMuted?: boolean
}

export const DimensionDisplayChip: FC<DimensionDisplayChipProps> = ({
    dimensionType,
    label,
    isMuted,
}) => (
    <span
        className={cx(classes.chip, { [classes.muted]: isMuted })}
        title={label}
        data-test="dimension-display-chip"
    >
        <span className={classes.icon}>
            <DimensionTypeIcon dimensionType={dimensionType} />
        </span>
        <span className={classes.label}>{label}</span>
    </span>
)

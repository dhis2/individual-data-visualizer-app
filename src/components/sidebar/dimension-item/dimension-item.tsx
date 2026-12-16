import { DimensionTypeIcon } from '@components/shared/dimension-type-icon'
import type { DimensionType } from '@types'
import cx from 'classnames'
import { type FC } from 'react'
import styles from './styles/dimension-item.module.css'

interface DimensionItemProps {
    name: string
    dimensionType: DimensionType
    selected?: boolean
    blocked?: boolean
    onClick?: (event: React.MouseEvent) => void
}

export const DimensionItem: FC<DimensionItemProps> = ({
    name,
    dimensionType,
    selected,
    blocked,
    onClick,
}) => (
    <button
        type="button"
        className={cx(styles.dimensionItem, {
            [styles.selected]: selected,
            [styles.blocked]: blocked,
        })}
        onClick={onClick}
        data-test="dimension-item"
    >
        <span className={styles.icon}>
            <DimensionTypeIcon dimensionType={dimensionType} />
        </span>
        <span className={styles.label}>{name}</span>
    </button>
)

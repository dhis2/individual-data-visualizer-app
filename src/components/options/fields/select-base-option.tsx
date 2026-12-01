import {
    SingleSelectField,
    SingleSelectOption,
    type SingleSelectFieldProps,
} from '@dhis2/ui'
import { useOptionsField } from '@hooks'
import { type FC } from 'react'
import type { OptionRecord } from './types'

type SelectBaseOptionProps = SingleSelectFieldProps & {
    option: OptionRecord & {
        items: { label: string; value: string | number }[]
    }
}

export const SelectBaseOption: FC<SelectBaseOptionProps> = ({
    option,
    dataTest = option.name,
    inputWidth = '280px',
    ...rest
}) => {
    const [value, setValue] = useOptionsField(option.name)

    return (
        <div>
            <SingleSelectField
                {...rest}
                onChange={({ selected }) =>
                    setValue(
                        option.items.find(
                            (item) => String(item.value) === selected
                        )?.value
                    )
                }
                selected={
                    value !== undefined && value !== null
                        ? String(value)
                        : undefined
                }
                inputWidth={inputWidth}
                dense
                dataTest={`${dataTest}-select`}
            >
                {option.items.map(({ value, label }) => (
                    <SingleSelectOption
                        key={value}
                        value={String(value)}
                        label={label}
                        dataTest={`${dataTest}-option-${value}`}
                    />
                ))}
            </SingleSelectField>
        </div>
    )
}

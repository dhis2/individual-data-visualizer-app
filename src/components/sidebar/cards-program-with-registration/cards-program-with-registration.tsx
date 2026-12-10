import { useIsProgramWithProgramIndicators } from '@hooks'
import type { DataSourceProgramWithRegistration } from '@types'
import type { FC } from 'react'
import { CardEnrollment } from './card-enrollment'
import { CardEvent } from './card-event'
import { CardProgramIndicators } from './card-program-indicators'
import { CardTrackedEntityType } from './card-tracked-entity-type'

type CardsProgramWithRegistrationProps = {
    program: DataSourceProgramWithRegistration
}

export const CardsProgramWithRegistration: FC<
    CardsProgramWithRegistrationProps
> = ({ program }) => {
    const isProgramWithProgramIndicators = useIsProgramWithProgramIndicators(
        program.id
    )
    return (
        <>
            <CardTrackedEntityType program={program} />
            <CardEnrollment program={program} />
            <CardEvent program={program} />
            {isProgramWithProgramIndicators && (
                <CardProgramIndicators program={program} />
            )}
        </>
    )
}

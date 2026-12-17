import i18n from '@dhis2/d2-i18n'
import {
    CircularLoader,
    IconCross16,
    IconErrorFilled16,
    IconSearch16,
    theme,
} from '@dhis2/ui'
import { useAppSelector, useAppStore } from '@hooks'
import {
    getAllDimensionListLoadErrors,
    isAnyDimensionListLoading,
    setSearchTerm,
} from '@store/dimensions-selection-slice'
import cx from 'classnames'
import {
    type FC,
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
    type ChangeEventHandler,
} from 'react'
import { useDebounceCallback, useDebounceValue } from 'usehooks-ts'
import classes from './styles/unified-search-input.module.css'

const DEBOUNCE_TIME_SEARCH_TERM = 250
const DEBOUNCE_TIME_LOADER = 250
const DEBOUNCE_TIME_HELPMESSAGE = 2000
const MIN_SEARCH_TERM_LENGTH = 2
const SEARCH_ERROR_ID = 'search-error'
const SEARCH_HELP_ID = 'search-help'

const isValidSearchTerm = (searchTerm: string) =>
    searchTerm.length === 0 || searchTerm.length >= MIN_SEARCH_TERM_LENGTH

export const UnifiedSearchInput: FC = () => {
    const store = useAppStore()
    const isLoading = useAppSelector(isAnyDimensionListLoading)
    const errors = useAppSelector(getAllDimensionListLoadErrors)
    const inputRef = useRef<HTMLInputElement>(null)
    const [text, setText] = useState(() => {
        const state = store.getState()
        return state.dimensionSelection.searchTerm
    })
    const [helpMessage, setHelpMessage] = useState<string | undefined>(
        undefined
    )
    const [debouncedSearchTerm] = useDebounceValue(
        text,
        DEBOUNCE_TIME_SEARCH_TERM
    )
    const [debouncedIsLoading] = useDebounceValue(
        isLoading,
        DEBOUNCE_TIME_LOADER
    )
    const debouncedSetHelpMessage = useDebounceCallback(
        setHelpMessage,
        DEBOUNCE_TIME_HELPMESSAGE
    )
    const onChange: ChangeEventHandler<HTMLInputElement> = useCallback(
        (event) => {
            const { value } = event.target
            setText(value)
            if (!isValidSearchTerm(value)) {
                debouncedSetHelpMessage(
                    i18n.t('Enter at least {{- count}} characters to search', {
                        count: MIN_SEARCH_TERM_LENGTH,
                    })
                )
            } else {
                setHelpMessage(undefined)
                debouncedSetHelpMessage.cancel()
            }
        },
        [debouncedSetHelpMessage]
    )
    const onClear = useCallback(() => {
        setText('')
        setHelpMessage(undefined)
        debouncedSetHelpMessage.cancel()
        inputRef.current?.focus()
    }, [debouncedSetHelpMessage])
    const errorMessage = useMemo<string | undefined>(
        () =>
            errors.length === 0
                ? undefined
                : i18n.t('Something went wrong while searching.'),
        [errors.length]
    )
    const describedBy = useMemo(() => {
        const messages: string[] = []

        if (errorMessage) {
            messages.push(SEARCH_ERROR_ID)
        }
        if (helpMessage) {
            messages.push(SEARCH_HELP_ID)
        }

        return messages.length === 0 ? undefined : messages.join(' ')
    }, [errorMessage, helpMessage])

    useEffect(() => {
        const state = store.getState()
        const currentSearchTerm = state.dimensionSelection.searchTerm

        /* This blocks searchTerm updates while lists are loading, which
         * prevents race conditions in the dimension list hooks.
         * The thinking behind this logic is that it's OK to block the store
         * update while isLoading is true because eventually the fetch will
         * complete and this effect will run again to update the store. */
        if (
            isValidSearchTerm(debouncedSearchTerm) &&
            !isLoading &&
            currentSearchTerm !== debouncedSearchTerm
        ) {
            store.dispatch(setSearchTerm(debouncedSearchTerm))
        }
    }, [store, debouncedSearchTerm, isLoading])

    return (
        <div className={classes.container}>
            <div className={classes.inputWrap}>
                <input
                    ref={inputRef}
                    type="search"
                    value={text}
                    placeholder={i18n.t('Search')}
                    onChange={onChange}
                    aria-describedby={describedBy}
                    data-test="unified-search-input"
                    className={cx(classes.input, {
                        [classes.error]: !!errorMessage,
                        [classes.loading]: debouncedIsLoading,
                        [classes.hasClear]: text.length > 0,
                    })}
                />
                <span className={classes.searchIcon} aria-hidden="true">
                    <IconSearch16 />
                </span>
                {text.length > 0 && (
                    <button
                        type="button"
                        aria-label={i18n.t('Clear search')}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={onClear}
                        className={classes.clearButton}
                        data-test="search-clear-button"
                    >
                        <IconCross16 />
                    </button>
                )}
                {debouncedIsLoading && (
                    <span
                        className={cx(classes.statusIcon, {
                            [classes.statusIconShifted]: text.length > 0,
                        })}
                        aria-hidden="true"
                        data-test="search-loader"
                    >
                        <CircularLoader extrasmall />
                    </span>
                )}
                {!!errorMessage && (
                    <span
                        className={cx(classes.statusIcon, {
                            [classes.statusIconShifted]: text.length > 0,
                        })}
                        aria-hidden="true"
                        data-test="search-error-icon"
                    >
                        <IconErrorFilled16 color={theme.error} />
                    </span>
                )}
            </div>
            {!!errorMessage && (
                <div
                    id={SEARCH_ERROR_ID}
                    className={cx(classes.help, classes.errorHelp)}
                    data-test="search-error-message"
                >
                    {errorMessage}
                </div>
            )}
            {!!helpMessage && (
                <div
                    id={SEARCH_HELP_ID}
                    className={classes.help}
                    data-test="search-help-message"
                >
                    {helpMessage}
                </div>
            )}
        </div>
    )
}

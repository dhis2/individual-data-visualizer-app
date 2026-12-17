import { describe, expect, it } from 'vitest'
import { combineSearchResults } from '../search-results'

describe('combineSearchResults', () => {
    it('is pending before every list has reported', () => {
        expect(combineSearchResults(['found', undefined])).toBe('pending')
    })

    it('is pending while any list waits for its results', () => {
        expect(combineSearchResults(['found', 'pending'])).toBe('pending')
    })

    it('is pending without lists', () => {
        expect(combineSearchResults([])).toBe('pending')
    })

    it('is found when any list has results', () => {
        expect(combineSearchResults(['notFound', 'found'])).toBe('found')
    })

    it('is notFound when no list has results', () => {
        expect(combineSearchResults(['notFound', 'notFound'])).toBe('notFound')
    })
})

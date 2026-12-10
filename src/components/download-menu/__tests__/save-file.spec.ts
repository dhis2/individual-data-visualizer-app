import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { saveFile } from '../save-file'

const url = new URL('https://test.tld/api/43/analytics/events/query/p1.csv')

const stubFetch = (response: Response) => {
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
}

describe('saveFile', () => {
    let clickedLinks: HTMLAnchorElement[]
    const revokeObjectURL = vi.fn()

    beforeEach(() => {
        clickedLinks = []
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
            function (this: HTMLAnchorElement) {
                clickedLinks.push(this)
            }
        )
        vi.stubGlobal(
            'URL',
            class extends URL {
                static createObjectURL = () => 'blob:file'
                static revokeObjectURL = revokeObjectURL
            }
        )
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it('fetches the url with the session cookie', async () => {
        const fetchMock = stubFetch(new Response('a,b'))

        await saveFile(url, 'data.csv')

        expect(fetchMock).toHaveBeenCalledWith(url, { credentials: 'include' })
    })

    it('saves the file under the name the server gives it', async () => {
        stubFetch(
            new Response('a,b', {
                headers: {
                    'Content-Disposition': 'attachment; filename="events.csv"',
                },
            })
        )

        await saveFile(url, 'data.csv')

        expect(clickedLinks).toHaveLength(1)
        expect(clickedLinks[0].download).toBe('events.csv')
        expect(clickedLinks[0].href).toBe('blob:file')
    })

    it('saves the file under the fallback name when the server gives none', async () => {
        stubFetch(new Response('a,b'))

        await saveFile(url, 'data.csv')

        expect(clickedLinks[0].download).toBe('data.csv')
    })

    it('revokes the file url once the browser has had time to read it', async () => {
        vi.useFakeTimers()
        stubFetch(new Response('a,b'))

        await saveFile(url, 'data.csv')

        vi.advanceTimersByTime(39_999)
        expect(revokeObjectURL).not.toHaveBeenCalled()
        vi.advanceTimersByTime(1)
        expect(revokeObjectURL).toHaveBeenCalledWith('blob:file')
    })

    it('throws when the request is redirected to the login page', async () => {
        const loginPage = new Response('<html>Login</html>', {
            headers: { 'Content-Type': 'text/html' },
        })
        Object.defineProperty(loginPage, 'redirected', { value: true })
        stubFetch(loginPage)

        await expect(saveFile(url, 'data.csv')).rejects.toThrow(
            'Your session has ended'
        )
        expect(clickedLinks).toHaveLength(0)
    })

    it('throws the server message when the request fails with a JSON error', async () => {
        stubFetch(
            Response.json({ message: 'Dimension is invalid' }, { status: 409 })
        )

        await expect(saveFile(url, 'data.csv')).rejects.toThrow(
            'Dimension is invalid'
        )
        expect(clickedLinks).toHaveLength(0)
    })

    it('throws a generic message when the request fails without a JSON error', async () => {
        stubFetch(
            new Response('<html>Internal Server Error</html>', {
                status: 500,
                headers: { 'Content-Type': 'text/html' },
            })
        )

        await expect(saveFile(url, 'data.csv')).rejects.toThrow(
            'The file could not be downloaded'
        )
    })
})

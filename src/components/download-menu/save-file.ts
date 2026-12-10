const REVOKE_DELAY_MS = 40_000

/* The Content-Disposition header is only readable on a same-origin request:
 * DHIS2 does not expose it to CORS requests, such as the dev server's. */
const getFileName = (response: Response): string | undefined =>
    response.headers
        .get('Content-Disposition')
        ?.match(/filename="?([^";]+)"?/)?.[1]

export class SessionEndedError extends Error {
    constructor() {
        super('The session has ended')
        this.name = 'SessionEndedError'
    }
}

export const saveFile = async (
    url: URL,
    fallbackFileName: string
): Promise<void> => {
    const response = await fetch(url, { credentials: 'include' })

    /* Without a session DHIS2 redirects to the login page, which fetch
     * follows and receives as a 200 HTML page. */
    if (response.redirected) {
        throw new SessionEndedError()
    }

    if (!response.ok) {
        throw new Error(`The download failed with HTTP ${response.status}`)
    }

    const objectUrl = URL.createObjectURL(await response.blob())
    const link = document.createElement('a')
    link.href = objectUrl
    link.download = getFileName(response) ?? fallbackFileName
    document.body.append(link)
    link.click()
    link.remove()
    /* Revoking the URL frees the memory the file takes up, which otherwise
     * stays in use until the page is closed. Revoking it before the browser
     * has saved the file could break the download, and nothing tells us when
     * saving is done, so we wait well past that point. */
    setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_DELAY_MS)
}

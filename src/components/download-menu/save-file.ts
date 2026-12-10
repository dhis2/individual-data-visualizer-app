import i18n from '@dhis2/d2-i18n'

const REVOKE_DELAY_MS = 40_000

/* The Content-Disposition header is only readable on a same-origin request:
 * DHIS2 does not expose it to CORS requests, such as the dev server's. */
const getFileName = (response: Response): string | undefined =>
    response.headers
        .get('Content-Disposition')
        ?.match(/filename="?([^";]+)"?/)?.[1]

const getErrorMessage = async (response: Response): Promise<string> => {
    const fallbackMessage = i18n.t('The file could not be downloaded')
    if (!response.headers.get('Content-Type')?.includes('json')) {
        return fallbackMessage
    }
    try {
        const body: unknown = await response.json()
        const message =
            body && typeof body === 'object' && 'message' in body
                ? body.message
                : undefined
        return typeof message === 'string' ? message : fallbackMessage
    } catch {
        return fallbackMessage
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
        throw new Error(
            i18n.t('Your session has ended. Log in again to download the file.')
        )
    }

    if (!response.ok) {
        throw new Error(await getErrorMessage(response))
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

interface ClipboardWriter {
  write: (items: unknown[]) => Promise<void>
}

interface ClipboardItemConstructor {
  new (items: Record<string, Blob | Promise<Blob>>): unknown
}

interface ClipboardDeps {
  clipboard?: ClipboardWriter
  ClipboardItem?: ClipboardItemConstructor
  fetch?: (input: RequestInfo | URL) => Promise<{ blob: () => Promise<Blob> }>
}

const PNG_MIME_TYPE = 'image/png'

const defaultDeps = (): ClipboardDeps => ({
  clipboard: navigator.clipboard as ClipboardWriter | undefined,
  ClipboardItem: 'ClipboardItem' in window
    ? (window.ClipboardItem as ClipboardItemConstructor)
    : undefined,
  fetch,
})

/**
 * Copy a PNG data URL to the clipboard.
 *
 * `source` can be a data URL or a Promise of one. Pass a Promise when the
 * image is still being produced (for example, background removal), and call
 * this function directly from the click handler, before any `await`.
 *
 * Why: Safari and iOS only allow `clipboard.write()` while the user gesture
 * is still active. Any `await` before the write (fetching the blob, image
 * processing) ends the gesture and Safari rejects the write. The fix is to
 * call `clipboard.write()` synchronously with a ClipboardItem that holds a
 * Promise<Blob>. The browser waits for the Promise itself. Chromium and
 * Firefox support the same Promise form.
 *
 * Fallback: a browser that rejects Promise values in ClipboardItem gets one
 * retry with the resolved Blob. Those browsers do not need the gesture rule.
 */
export async function copyPngDataUrlToClipboard(
  source: string | Promise<string>,
  deps: ClipboardDeps = defaultDeps(),
): Promise<boolean> {
  const clipboard = deps.clipboard
  const ClipboardItem = deps.ClipboardItem
  const fetchData = deps.fetch

  if (!clipboard || !ClipboardItem || !fetchData) {
    return false
  }

  // Started now, awaited by the browser inside clipboard.write().
  const blobPromise = Promise.resolve(source)
    .then((dataUrl) => fetchData(dataUrl))
    .then((response) => response.blob())
    // Force the PNG type so it always matches the ClipboardItem key.
    .then((blob) =>
      blob.type === PNG_MIME_TYPE ? blob : new Blob([blob], { type: PNG_MIME_TYPE }),
    )
  // Avoid an "unhandled rejection" warning if the write fails before the
  // browser reads the Promise. Errors still reach the awaits below.
  blobPromise.catch(() => {})

  try {
    // No await before this line: it must run inside the user gesture.
    await clipboard.write([new ClipboardItem({ [PNG_MIME_TYPE]: blobPromise })])
    return true
  } catch (err) {
    try {
      // Retry with a resolved Blob for browsers without Promise support.
      const blob = await blobPromise
      await clipboard.write([new ClipboardItem({ [PNG_MIME_TYPE]: blob })])
      return true
    } catch (retryErr) {
      console.error('Clipboard copy failed', err, retryErr)
      return false
    }
  }
}

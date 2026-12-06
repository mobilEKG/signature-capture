import { describe, expect, it, vi } from 'vitest'
import { copyPngDataUrlToClipboard } from './clipboard.ts'

class TestClipboardItem {
  constructor(public readonly items: Record<string, Blob | Promise<Blob>>) {}
}

const pngBlob = () => new Blob(['png'], { type: 'image/png' })
const fetchPng = () => vi.fn(async () => ({ blob: async () => pngBlob() }))

describe('copyPngDataUrlToClipboard', () => {
  it('returns false when clipboard image writes are unsupported', async () => {
    await expect(
      copyPngDataUrlToClipboard('data:image/png;base64,abc', {
        clipboard: undefined,
        ClipboardItem: undefined,
        fetch: vi.fn(),
      }),
    ).resolves.toBe(false)
  })

  it('returns false when clipboard write fails', async () => {
    const write = vi.fn(async () => {
      throw new Error('denied')
    })

    await expect(
      copyPngDataUrlToClipboard('data:image/png;base64,abc', {
        clipboard: { write },
        ClipboardItem: TestClipboardItem,
        fetch: fetchPng(),
      }),
    ).resolves.toBe(false)
  })

  it('returns true after writing the PNG blob to the clipboard', async () => {
    const write = vi.fn(async (items: unknown[]) => {
      // Simulate the browser reading the Promise value.
      await (items[0] as TestClipboardItem).items['image/png']
    })

    await expect(
      copyPngDataUrlToClipboard('data:image/png;base64,abc', {
        clipboard: { write },
        ClipboardItem: TestClipboardItem,
        fetch: fetchPng(),
      }),
    ).resolves.toBe(true)

    expect(write).toHaveBeenCalledTimes(1)
    expect(write.mock.calls[0][0][0]).toBeInstanceOf(TestClipboardItem)
  })

  it('calls clipboard.write synchronously, before the image is ready', async () => {
    // Safari rejects the write if any await runs before it. The write must
    // happen in the same tick as the call, with a Promise<Blob> value.
    let resolveImage: (dataUrl: string) => void = () => {}
    const imagePromise = new Promise<string>((resolve) => {
      resolveImage = resolve
    })
    const write = vi.fn(async (items: unknown[]) => {
      await (items[0] as TestClipboardItem).items['image/png']
    })

    const result = copyPngDataUrlToClipboard(imagePromise, {
      clipboard: { write },
      ClipboardItem: TestClipboardItem,
      fetch: fetchPng(),
    })

    // No await yet: the write must already have started.
    expect(write).toHaveBeenCalledTimes(1)
    const value = (write.mock.calls[0][0][0] as TestClipboardItem).items['image/png']
    expect(value).toBeInstanceOf(Promise)

    resolveImage('data:image/png;base64,abc')
    await expect(result).resolves.toBe(true)
    await expect(value).resolves.toMatchObject({ type: 'image/png' })
  })

  it('retries with a resolved Blob when Promise values are unsupported', async () => {
    const write = vi.fn(async (items: unknown[]) => {
      const value = (items[0] as TestClipboardItem).items['image/png']
      if (value instanceof Promise) {
        throw new TypeError('Promise values are not supported')
      }
    })

    await expect(
      copyPngDataUrlToClipboard('data:image/png;base64,abc', {
        clipboard: { write },
        ClipboardItem: TestClipboardItem,
        fetch: fetchPng(),
      }),
    ).resolves.toBe(true)

    expect(write).toHaveBeenCalledTimes(2)
    const retryValue = (write.mock.calls[1][0][0] as TestClipboardItem).items['image/png']
    expect(retryValue).toBeInstanceOf(Blob)
  })

  it('returns false when the image cannot be produced', async () => {
    const write = vi.fn(async (items: unknown[]) => {
      await (items[0] as TestClipboardItem).items['image/png']
    })

    await expect(
      copyPngDataUrlToClipboard(Promise.reject(new Error('processing failed')), {
        clipboard: { write },
        ClipboardItem: TestClipboardItem,
        fetch: fetchPng(),
      }),
    ).resolves.toBe(false)
  })

  it('labels a blob without a type as image/png', async () => {
    const write = vi.fn(async (items: unknown[]) => {
      await (items[0] as TestClipboardItem).items['image/png']
    })

    const result = copyPngDataUrlToClipboard('data:image/png;base64,abc', {
      clipboard: { write },
      ClipboardItem: TestClipboardItem,
      fetch: vi.fn(async () => ({ blob: async () => new Blob(['png']) })),
    })

    await expect(result).resolves.toBe(true)
    const value = (write.mock.calls[0][0][0] as TestClipboardItem).items['image/png']
    await expect(value).resolves.toMatchObject({ type: 'image/png' })
  })
})

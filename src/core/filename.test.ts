import { describe, expect, it } from 'vitest'
import { signatureFilename } from './filename.ts'

describe('signatureFilename', () => {
  it('uses a Windows-safe local timestamp', () => {
    const name = signatureFilename(new Date(2026, 0, 2, 3, 4, 5))

    expect(name).toBe('signature_2026-01-02T03-04-05.png')
    // Characters that Windows forbids in file names.
    expect(name).not.toMatch(/[<>:"/\\|?*]/)
  })
})

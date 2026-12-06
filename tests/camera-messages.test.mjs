import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Every language must define the new camera and save messages, or users see
// the raw key.
const i18n = readFileSync(new URL('../src/core/i18n.tsx', import.meta.url), 'utf8')
const languages = ['en', 'es', 'fr', 'zh']

describe('camera and save messages', () => {
  it.each([
    'camera_permission_denied',
    'camera_not_found',
    'camera_in_use',
    'camera_unavailable',
    'signature_processing_failed',
    'signature_save_failed',
  ])('%s is translated in every language', (key) => {
    const count = i18n.match(new RegExp(`^\\s+${key}:`, 'gm'))?.length ?? 0
    expect(count).toBe(languages.length)
  })
})

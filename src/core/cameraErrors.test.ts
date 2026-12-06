import { describe, expect, it } from 'vitest'
import { getCameraErrorKey } from './cameraErrors.ts'

const domError = (name: string) => Object.assign(new Error(name), { name })

describe('getCameraErrorKey', () => {
  it.each([
    ['NotAllowedError', 'camera_permission_denied'],
    ['SecurityError', 'camera_permission_denied'],
    ['NotFoundError', 'camera_not_found'],
    ['OverconstrainedError', 'camera_not_found'],
    ['NotReadableError', 'camera_in_use'],
    ['AbortError', 'camera_in_use'],
    ['TypeError', 'camera_unavailable'],
  ])('maps %s to %s', (name, key) => {
    expect(getCameraErrorKey(domError(name))).toBe(key)
  })

  it('falls back for values that are not errors', () => {
    expect(getCameraErrorKey(undefined)).toBe('camera_unavailable')
    expect(getCameraErrorKey('boom')).toBe('camera_unavailable')
  })
})

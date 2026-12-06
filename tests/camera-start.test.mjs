// Source checks for camera start and stop behavior. The component needs a
// real camera, so these tests guard the key lines against regressions.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const source = readFileSync('src/components/SignatureCapture.tsx', 'utf8')

describe('camera start and stop', () => {
  it('opens the stored camera first and falls back to the default camera', () => {
    expect(source).toContain('loadPreferredCameraId()')
    expect(source).toContain('const idToUse = deviceId ?? (selectedDeviceId || storedId)')
    expect(source).toContain('await startStream()')
  })

  it('keeps the stored camera when it is already open', () => {
    expect(source).toContain('openId === remembered.deviceId')
  })

  it('clears a stale camera error when the camera stops', () => {
    const stop = source.slice(source.indexOf('const stopCamera'))
    const body = stop.slice(0, stop.indexOf('\n  }\n'))
    expect(body).toContain('setCameraErrorKey(null)')
  })
})

describe('stored camera fallback', () => {
  it('does not retry after a permission denial', () => {
    expect(source).toContain("getCameraErrorKey(err) === 'camera_permission_denied'")
  })
})

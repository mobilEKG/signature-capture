import { describe, expect, it } from 'vitest'
import {
  CAMERA_STORAGE_KEY,
  findPreferredCamera,
  loadPreferredCameraId,
  savePreferredCameraId,
} from './cameraPreference.ts'

const memoryStorage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value)
    },
  }
}

const throwingStorage = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
}

describe('camera preference', () => {
  it('saves and finds a connected camera', () => {
    const storage = memoryStorage()
    savePreferredCameraId('cam-2', storage)

    expect(storage.getItem(CAMERA_STORAGE_KEY)).toBe('cam-2')
    expect(
      findPreferredCamera([{ deviceId: 'cam-1' }, { deviceId: 'cam-2' }], storage),
    ).toEqual({ deviceId: 'cam-2' })
  })

  it('ignores a stored camera that is no longer connected', () => {
    const storage = memoryStorage()
    savePreferredCameraId('gone', storage)

    expect(findPreferredCamera([{ deviceId: 'cam-1' }], storage)).toBeNull()
  })

  it('does not store an empty device id', () => {
    const storage = memoryStorage()
    savePreferredCameraId('', storage)

    expect(loadPreferredCameraId(storage)).toBeNull()
  })

  it('ignores storage errors', () => {
    expect(() => savePreferredCameraId('cam-1', throwingStorage)).not.toThrow()
    expect(loadPreferredCameraId(throwingStorage)).toBeNull()
    expect(findPreferredCamera([{ deviceId: 'cam-1' }], undefined)).toBeNull()
  })
})

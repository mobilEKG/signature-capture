/**
 * Remember the camera the user last used, so the next visit can start it
 * directly instead of opening every camera to score it. Probing each camera
 * is slow, flashes camera lights, and fails on some drivers while another
 * stream is open.
 *
 * Device IDs are per-origin, random strings that browsers may reset (for
 * example after clearing site data). A stored ID that no longer matches a
 * device is ignored. Storage errors (private mode, blocked storage) are
 * ignored too, because the preference is only a convenience.
 */
export const CAMERA_STORAGE_KEY = 'signature-capture.cameraId'

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

const defaultStorage = (): StorageLike | undefined => {
  try {
    return window.localStorage
  } catch {
    return undefined
  }
}

export function loadPreferredCameraId(
  storage: StorageLike | undefined = defaultStorage(),
): string | null {
  try {
    return storage?.getItem(CAMERA_STORAGE_KEY) || null
  } catch {
    return null
  }
}

export function savePreferredCameraId(
  deviceId: string,
  storage: StorageLike | undefined = defaultStorage(),
) {
  if (!deviceId) return
  try {
    storage?.setItem(CAMERA_STORAGE_KEY, deviceId)
  } catch {
    // Ignore: storage can be full or blocked.
  }
}

/** Return the stored camera when it is still connected, otherwise null. */
export function findPreferredCamera<T extends { deviceId: string }>(
  devices: T[],
  storage: StorageLike | undefined = defaultStorage(),
): T | null {
  const storedId = loadPreferredCameraId(storage)
  if (!storedId) return null
  return devices.find((device) => device.deviceId === storedId) ?? null
}

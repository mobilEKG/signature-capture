/**
 * Map a getUserMedia error to an i18n message key.
 *
 * Browsers report camera failures as DOMException names. Showing "permission
 * denied" for every failure sent users to the wrong fix, for example when no
 * camera exists or another app is using it.
 * Names: https://developer.mozilla.org/docs/Web/API/MediaDevices/getUserMedia#exceptions
 */
export type CameraErrorKey =
  | 'camera_permission_denied'
  | 'camera_not_found'
  | 'camera_in_use'
  | 'camera_unavailable'

export function getCameraErrorKey(error: unknown): CameraErrorKey {
  const name =
    error && typeof error === 'object' && 'name' in error
      ? String((error as { name: unknown }).name)
      : ''

  // PermissionDeniedError, DevicesNotFoundError, and TrackStartError are
  // older Chrome and Firefox names for the same failures.
  switch (name) {
    case 'NotAllowedError':
    case 'SecurityError':
    case 'PermissionDeniedError':
      return 'camera_permission_denied'
    case 'NotFoundError':
    case 'OverconstrainedError':
    case 'DevicesNotFoundError':
      return 'camera_not_found'
    case 'NotReadableError':
    case 'TrackStartError':
    case 'AbortError':
      return 'camera_in_use'
    default:
      return 'camera_unavailable'
  }
}

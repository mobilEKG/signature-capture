/**
 * Build a download name such as signature_2026-12-06T18-30-05.png.
 *
 * Colons are not allowed in Windows file names, and browsers replace them in
 * different ways, so the time uses dashes. Local time matches what the user
 * sees on their clock.
 */
export function signatureFilename(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const date = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
  const time = [pad(now.getHours()), pad(now.getMinutes()), pad(now.getSeconds())].join('-')
  return `signature_${date}T${time}.png`
}

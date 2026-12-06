// Stamp dist/sw.js with a build ID so each deploy uses a new cache name.
//
// Why: the service worker caches every same-origin GET. With a fixed cache
// name, hashed assets from old builds stayed cached forever. A per-build name
// lets the activate handler delete the previous cache. Changing the file
// bytes also makes browsers install the new worker.
//
// The ID is a short SHA-256 of the sorted file list under dist/assets. Vite
// puts a content hash in every asset name, so the ID changes when any asset
// changes and stays the same for identical builds.
import { createHash } from 'node:crypto'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

export const BUILD_ID_PLACEHOLDER = '__BUILD_ID__'
export const PRECACHE_PLACEHOLDER = '/*__PRECACHE_ASSETS__*/'

export async function listBuildAssets(distRoot) {
  const assets = await readdir(join(distRoot, 'assets'))
  return assets.sort().map((name) => `/assets/${name}`)
}

export async function computeBuildId(distRoot) {
  const assets = await readdir(join(distRoot, 'assets'))
  return createHash('sha256').update(assets.sort().join('\n')).digest('hex').slice(0, 12)
}

export async function versionServiceWorker(distRoot) {
  const swPath = join(distRoot, 'sw.js')
  const source = await readFile(swPath, 'utf8')
  for (const placeholder of [BUILD_ID_PLACEHOLDER, PRECACHE_PLACEHOLDER]) {
    if (!source.includes(placeholder)) {
      // Fail the build instead of shipping a worker that never changes or
      // cannot start offline.
      throw new Error(`${swPath} has no ${placeholder} placeholder`)
    }
  }
  const buildId = await computeBuildId(distRoot)
  // JSON array items, inserted inside the existing [ ] of BUILD_ASSET_URLS.
  const assetList = (await listBuildAssets(distRoot))
    .map((url) => JSON.stringify(url))
    .join(', ')
  await writeFile(
    swPath,
    source
      .replaceAll(BUILD_ID_PLACEHOLDER, buildId)
      .replace(PRECACHE_PLACEHOLDER, assetList),
  )
  return buildId
}

// Run only when called as a script, not when imported by tests.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const distRoot = resolve(fileURLToPath(new URL('..', import.meta.url)), 'dist')
  const buildId = await versionServiceWorker(distRoot)
  console.log(`Service worker build ID: ${buildId}`)
}

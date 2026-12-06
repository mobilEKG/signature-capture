import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import vm from 'node:vm'
import {
  BUILD_ID_PLACEHOLDER,
  PRECACHE_PLACEHOLDER,
  versionServiceWorker,
} from '../scripts/version-service-worker.mjs'

async function makeDist(assetNames) {
  const dist = await mkdtemp(join(tmpdir(), 'sw-dist-'))
  await mkdir(join(dist, 'assets'))
  for (const name of assetNames) {
    await writeFile(join(dist, 'assets', name), '')
  }
  const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
  await writeFile(join(dist, 'sw.js'), source)
  return dist
}

describe('service worker versioning', () => {
  it('keeps the placeholder in the source worker', async () => {
    const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
    expect(source).toContain(BUILD_ID_PLACEHOLDER)
  })

  it('stamps a build ID that changes when assets change', async () => {
    const first = await makeDist(['main-aaa.js', 'main-aaa.css'])
    const second = await makeDist(['main-bbb.js', 'main-aaa.css'])

    const firstId = await versionServiceWorker(first)
    const secondId = await versionServiceWorker(second)
    const stamped = await readFile(join(first, 'sw.js'), 'utf8')

    expect(firstId).toMatch(/^[0-9a-f]{12}$/)
    expect(secondId).not.toBe(firstId)
    expect(stamped).not.toContain(BUILD_ID_PLACEHOLDER)
    expect(stamped).toContain(firstId)
  })

  it('gives identical builds the same ID', async () => {
    const a = await makeDist(['main-aaa.js'])
    const b = await makeDist(['main-aaa.js'])

    expect(await versionServiceWorker(a)).toBe(await versionServiceWorker(b))
  })

  it('fails when the placeholder is missing', async () => {
    const dist = await makeDist(['main-aaa.js'])
    await writeFile(join(dist, 'sw.js'), "const CACHE_NAME = 'fixed'")

    await expect(versionServiceWorker(dist)).rejects.toThrow(BUILD_ID_PLACEHOLDER)
  })

  it('precaches this build\'s hashed assets during install', async () => {
    // Without the bundles in the new cache, the app cannot start offline
    // after the old cache is deleted on activate.
    const dist = await makeDist(['main-abc.js', 'main-abc.css'])
    await versionServiceWorker(dist)
    const stamped = await readFile(join(dist, 'sw.js'), 'utf8')
    expect(stamped).not.toContain(PRECACHE_PLACEHOLDER)

    const handlers = new Map()
    let added = []
    const cache = { addAll: async (urls) => { added = urls } }
    vm.runInNewContext(stamped, {
      self: {
        addEventListener: (type, handler) => handlers.set(type, handler),
        skipWaiting: () => {},
        clients: { claim: () => {} },
        location: { origin: 'https://example.test' },
      },
      caches: { open: async () => cache, keys: async () => [] },
      fetch: async () => new Response(''),
      Response,
      URL,
      Promise,
    })
    let pending
    handlers.get('install')({ waitUntil: (p) => { pending = p } })
    await pending

    expect(added).toEqual(
      expect.arrayContaining(['/index.html', '/assets/main-abc.js', '/assets/main-abc.css']),
    )
  })

  it('keeps the source worker valid before stamping', async () => {
    const source = await readFile(new URL('../public/sw.js', import.meta.url), 'utf8')
    expect(source).toContain(PRECACHE_PLACEHOLDER)
    // The placeholder is a comment, so the unstamped file still parses.
    expect(() => new vm.Script(source)).not.toThrow()
  })
})

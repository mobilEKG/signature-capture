// GitHub Actions replaced the deleted CNB pipeline as the only CI.
import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('CI workflow', () => {
  it('runs npm run check on pull requests and main', () => {
    const workflow = readFileSync('.github/workflows/check.yml', 'utf8')

    expect(workflow).toMatch(/^\s*pull_request:/m)
    expect(workflow).toMatch(/^\s*push:/m)
    expect(workflow).toContain('npm ci')
    expect(workflow).toContain('npm run check')
  })

  it('has no CNB pipeline or CNB links left', () => {
    expect(existsSync('.cnb.yml')).toBe(false)
    for (const file of ['README.md', 'README.zh-CN.md']) {
      expect(readFileSync(file, 'utf8')).not.toMatch(/cnb/i)
    }
  })
})

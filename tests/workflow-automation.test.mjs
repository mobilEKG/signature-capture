import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

describe('Codex automation workflows', () => {
  it('matches Codex review authors by exact login instead of substring', () => {
    const workflow = readFileSync('.github/workflows/codex-auto-fix.yml', 'utf8')

    expect(workflow).not.toContain('includes("codex")')
    expect(workflow).toContain('codexReviewerLogins.has(reviewAuthor)')
  })

  it('does not use pull_request_target, which GitHub blocks in public repos', () => {
    // Since 2026-12-02 a pull_request_target workflow in a public repository
    // fails at startup unless an Actions policy allows it.
    const workflow = readFileSync('.github/workflows/codex-auto-review.yml', 'utf8')
    const triggers = workflow.split('\njobs:')[0]

    expect(triggers).not.toMatch(/^\s*pull_request_target:/m)
    expect(triggers).toMatch(/^\s*pull_request:/m)
  })

  it('runs Codex review only for same-repository PRs', () => {
    const workflow = readFileSync('.github/workflows/codex-auto-review.yml', 'utf8')

    expect(workflow).toContain(
      'github.event.pull_request.head.repo.full_name == github.event.pull_request.base.repo.full_name',
    )
  })
})

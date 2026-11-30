import { describe, expect, it } from 'vitest'
import { hasCardIssue, isCardIssue, staleCutoff } from '@/lib/admin-issues'

const description = 'Чат-бот отвечает абитуриентам на вопросы о приёме круглосуточно'

describe('hasCardIssue', () => {
  it('карточка с описанием и паспортом подтверждена, но без демо', () => {
    const project = { description, agentPassportPdf: '/passport.pdf' }
    expect(hasCardIssue(project, 'unconfirmed')).toBe(false)
    expect(hasCardIssue(project, 'nodemo')).toBe(true)
  })

  it('видео — это демо и подтверждение', () => {
    const project = { description, videoUrl: 'https://youtu.be/x' }
    expect(hasCardIssue(project, 'unconfirmed')).toBe(false)
    expect(hasCardIssue(project, 'nodemo')).toBe(false)
  })

  it('без описания не подтверждена даже с документом', () => {
    expect(hasCardIssue({ description: 'ИИ-проект', agentPassportPdf: '/passport.pdf' }, 'unconfirmed')).toBe(true)
  })
})

describe('isCardIssue', () => {
  it('узнаёт только значения, которые считаются по карточке', () => {
    expect(isCardIssue('unconfirmed')).toBe(true)
    expect(isCardIssue('nodemo')).toBe(true)
    expect(isCardIssue('nodesc')).toBe(false)
    expect(isCardIssue(undefined)).toBe(false)
  })
})

describe('staleCutoff', () => {
  const now = new Date('2026-11-30T12:00:00Z')

  it('stale30/60/90 — граница на N суток раньше', () => {
    expect(staleCutoff('stale30', now)?.toISOString()).toBe('2026-10-31T12:00:00.000Z')
    expect(staleCutoff('stale90', now)?.toISOString()).toBe('2026-09-01T12:00:00.000Z')
  })

  it('другие значения не дают границы', () => {
    expect(staleCutoff('stale7', now)).toBeNull()
    expect(staleCutoff(undefined, now)).toBeNull()
  })
})

import { describe, expect, it } from 'vitest'
import {
  collapseHistory, describeAudit, historyActor, parseStageChange, stageMarks, type AuditEntry,
} from '@/lib/project-history'
import { projectUpdateDetails } from '@/lib/stage-path'

const entry = (extra: Partial<AuditEntry>): AuditEntry => ({
  action: 'UPDATE', entity: 'project', details: null, createdAt: new Date('2026-11-20T10:00:00Z'), userId: 'u1', ...extra,
})

describe('parseStageChange', () => {
  it('читает то, что пишет projectUpdateDetails', () => {
    expect(parseStageChange(projectUpdateDetails('Чат-бот приёмной', 'PILOT', 'IMPLEMENTED')))
      .toEqual({ from: 'PILOT', to: 'IMPLEMENTED' })
  })

  it('без смены стадии и на чужом тексте — null', () => {
    expect(parseStageChange(projectUpdateDetails('Чат-бот приёмной', 'PILOT', 'PILOT'))).toBeNull()
    expect(parseStageChange('публикация: DRAFT → REVIEW')).toBeNull()
    expect(parseStageChange(null)).toBeNull()
  })

  it('«status: » в названии проекта не мешает', () => {
    expect(parseStageChange(projectUpdateDetails('Мониторинг status: OK → FAIL', 'IDEA', 'PROTOTYPE')))
      .toEqual({ from: 'IDEA', to: 'PROTOTYPE' })
    expect(parseStageChange('Мониторинг status: OK → FAIL')).toBeNull()
  })
})

describe('describeAudit', () => {
  const actors = { u1: historyActor('UNIVERSITY_REP'), u2: historyActor('ADMIN') }

  it('смена стадии и публикации — отдельные события с переходом', () => {
    expect(describeAudit(entry({ details: 'Бот · status: PILOT → IMPLEMENTED' }), actors))
      .toMatchObject({ kind: 'stage', from: 'PILOT', to: 'IMPLEMENTED', who: 'university' })
    expect(describeAudit(entry({ details: 'публикация: REVIEW → PUBLISHED', userId: 'u2' }), actors))
      .toMatchObject({ kind: 'publication', from: 'REVIEW', to: 'PUBLISHED', who: 'admin' })
  })

  it('обычная правка, создание, паспорт и файл', () => {
    expect(describeAudit(entry({ details: 'Бот' }))?.kind).toBe('edited')
    expect(describeAudit(entry({ action: 'CREATE', details: 'Бот' }))?.kind).toBe('created')
    expect(describeAudit(entry({ entity: 'passport', details: 'установлен' }))?.kind).toBe('passportSet')
    expect(describeAudit(entry({ entity: 'passport', action: 'DELETE' }))?.kind).toBe('passportRemoved')
    expect(describeAudit(entry({ entity: 'project_file', action: 'CREATE', details: 'Демо → проект p1' }))?.kind).toBe('fileAdded')
  })

  it('чужие записи и удаление в историю не попадают', () => {
    expect(describeAudit(entry({ action: 'DELETE' }))).toBeNull()
    expect(describeAudit(entry({ entity: 'project_file', action: 'DELETE' }))).toBeNull()
    expect(describeAudit(entry({ entity: 'session', action: 'LOGIN' }))).toBeNull()
  })

  it('автор без роли в справочнике — who: null', () => {
    expect(describeAudit(entry({ userId: null }))?.who).toBeNull()
    expect(describeAudit(entry({ userId: 'gone' }), actors)?.who).toBeNull()
  })
})

describe('collapseHistory', () => {
  it('одинаковые правки одного дня схлопываются, разные дни и авторы — нет', () => {
    const lines = [
      entry({ createdAt: new Date('2026-11-20T12:00:00Z') }),
      entry({ createdAt: new Date('2026-11-20T11:00:00Z') }),
      entry({ createdAt: new Date('2026-11-18T11:00:00Z') }),
      entry({ createdAt: new Date('2026-11-18T10:00:00Z'), userId: null }),
    ].map(item => describeAudit(item, { u1: 'university' })!)
    expect(collapseHistory(lines).map(line => line.count)).toEqual([2, 1, 1])
  })

  it('два разных перехода стадии в один день остаются двумя строками', () => {
    const lines = [
      entry({ details: 'Бот · status: PILOT → IMPLEMENTED' }),
      entry({ details: 'Бот · status: PROTOTYPE → PILOT' }),
    ].map(item => describeAudit(item)!)
    expect(collapseHistory(lines)).toHaveLength(2)
  })
})

describe('stageMarks', () => {
  it('для стадии берётся последний переход на неё', () => {
    const marks = stageMarks([
      entry({ details: 'Бот · status: PILOT → IMPLEMENTED', createdAt: new Date('2026-11-25T10:00:00Z') }),
      entry({ details: 'Бот · status: IMPLEMENTED → PILOT', createdAt: new Date('2026-11-22T10:00:00Z'), userId: 'u2' }),
      entry({ details: 'Бот · status: PILOT → IMPLEMENTED', createdAt: new Date('2026-11-20T10:00:00Z') }),
      entry({ details: 'Бот' }),
    ], { u1: 'university', u2: 'admin' })
    expect(marks.IMPLEMENTED).toEqual({ at: new Date('2026-11-25T10:00:00Z'), who: 'university' })
    expect(marks.PILOT).toEqual({ at: new Date('2026-11-22T10:00:00Z'), who: 'admin' })
    expect(marks.IDEA).toBeUndefined()
  })

  it('неизвестная стадия в журнале игнорируется', () => {
    expect(stageMarks([entry({ details: 'Бот · status: PILOT → ARCHIVED' })])).toEqual({})
  })
})

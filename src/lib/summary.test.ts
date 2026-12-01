import { describe, expect, it } from 'vitest'
import { attentionLines, buildCabinet, summaryText, type CabinetCard, type PortalSummary } from '@/lib/summary'

const TEXT = 'Чат-бот приёмной комиссии отвечает абитуриентам круглосуточно и снимает нагрузку с сотрудников.'
const LONG = TEXT.repeat(3)

const card = (id: string, extra: Partial<CabinetCard> = {}): CabinetCard => ({
  id, title: `Проект ${id}`, publication: 'PUBLISHED', status: 'PILOT',
  description: LONG, agentPassportPdf: '/passport.pdf', results: 'Работает', impact: 'Экономит время', leadName: 'Иванов',
  ...extra,
})

const summary: PortalSummary = {
  published: 855, confirmed: 403, universitiesWithProjects: 84,
  waitingReview: 119, waitingOverWeek: 114, withoutDescription: 117, neverLoggedIn: 47, users: 122,
}

describe('summaryText', () => {
  it('три строки: дата, цифры, что требует внимания', () => {
    const text = summaryText(summary, '30.11.2026', 'ru').split('\n')
    expect(text).toHaveLength(3)
    expect(text[0]).toContain('30.11.2026')
    expect(text[1]).toContain('855')
    expect(text[1]).toContain('403')
    expect(text[1]).toContain('119')
    expect(text[2]).toContain('114')
    expect(text[2]).toContain('47 из 122')
  })

  it('когда замечаний нет, так и пишет', () => {
    const calm = { ...summary, waitingOverWeek: 0, withoutDescription: 0, neverLoggedIn: 0 }
    expect(attentionLines(calm, 'ru')).toEqual([])
    expect(summaryText(calm, '30.11.2026', 'ru').split('\n')[2]).toBe('Требует внимания: ничего.')
  })

  it('казахская сводка не проваливается в русский', () => {
    expect(summaryText(summary, '30.11.2026', 'kz')).not.toContain('Опубликовано')
  })
})

describe('buildCabinet', () => {
  it('счётчики по публикации и подтверждению', () => {
    const cabinet = buildCabinet([
      card('a'),
      card('b', { publication: 'REVIEW' }),
      card('c', { publication: 'DRAFT', agentPassportPdf: null }),
    ])
    expect(cabinet).toMatchObject({ total: 3, confirmed: 2, onReview: 1, drafts: 1 })
  })

  it('первое действие — описание, даже если не хватает и остального', () => {
    const cabinet = buildCabinet([
      card('a', { description: '' }),
      card('b', { description: 'Описание не указано', agentPassportPdf: null }),
      card('c', { agentPassportPdf: null }),
    ])
    expect(cabinet.next).toEqual({ kind: 'description', count: 2, href: '/admin/projects?issue=nodesc' })
  })

  it('дальше по порядку: подтверждение, место внедрения, черновики, короткое описание', () => {
    expect(buildCabinet([card('a', { agentPassportPdf: null })]).next?.kind).toBe('evidence')
    expect(buildCabinet([card('a', { status: 'IMPLEMENTED', implementedAt: ' ' })]).next?.kind).toBe('place')
    expect(buildCabinet([card('a', { publication: 'DRAFT' })]).next?.kind).toBe('drafts')
    expect(buildCabinet([card('a', { description: TEXT })]).next?.kind).toBe('shortDescription')
  })

  it('документ есть, демо нет — это не «нет подтверждения»', () => {
    // у карточки паспорт без демо: чек-лист выдаёт желательный пункт demo, действие не нужно
    expect(buildCabinet([card('a')]).next).toBeNull()
  })

  it('ближе всего к подтверждению — карточки с одним обязательным пробелом, не больше трёх', () => {
    const cabinet = buildCabinet([
      card('a', { agentPassportPdf: null }),
      card('b', { description: '', agentPassportPdf: null }),
      card('c', { status: 'SCALED' }),
      card('d', { description: '' }),
      card('e', { agentPassportPdf: null }),
      card('f'),
    ])
    expect(cabinet.nearest).toEqual([
      { id: 'a', title: 'Проект a', missing: 'documents' },
      { id: 'c', title: 'Проект c', missing: 'implementedAt' },
      { id: 'd', title: 'Проект d', missing: 'description' },
    ])
  })

  it('пустой вуз — нули и без действий', () => {
    expect(buildCabinet([])).toEqual({ total: 0, confirmed: 0, onReview: 0, drafts: 0, next: null, nearest: [] })
  })
})

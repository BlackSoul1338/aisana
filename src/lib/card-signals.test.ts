import { describe, expect, it } from 'vitest'
import {
  duplicateDescriptions, queueAge, sharedLinks, stageTextMismatch, unfilledPlaceholders, type SignalProject,
} from '@/lib/card-signals'

const TEXT = 'Чат-бот приёмной комиссии отвечает абитуриентам круглосуточно.'
const card = (id: string, extra: Partial<SignalProject> = {}): SignalProject =>
  ({ id, status: 'PILOT', description: `${TEXT} Карточка ${id}.`, files: [], ...extra })

describe('sharedLinks', () => {
  it('один адрес у двух карточек — сигнал; регистр и завершающий «/» не важны', () => {
    const groups = sharedLinks([
      card('a', { files: [{ url: 'https://ai.edu.kz/Demo' }] }),
      card('b', { files: [{ url: ' https://AI.edu.kz/demo/ ' }] }),
      card('c', { files: [{ url: 'https://ai.edu.kz/other' }] }),
    ])
    expect(groups).toEqual([{ url: 'https://ai.edu.kz/demo', projectIds: ['a', 'b'] }])
  })

  it('та же ссылка дважды в одной карточке — не сигнал', () => {
    expect(sharedLinks([card('a', { files: [{ url: 'https://x.kz' }, { url: 'https://x.kz/' }] })])).toEqual([])
  })

  it('пустые адреса не склеиваются', () => {
    expect(sharedLinks([card('a', { files: [{ url: null }] }), card('b', { files: [{ url: '' }] })])).toEqual([])
  })
})

describe('stageTextMismatch', () => {
  it('«внедрено» или «масштабировано» с пилотом или планами в тексте — сигнал', () => {
    expect(stageTextMismatch([
      card('a', { status: 'IMPLEMENTED', description: 'Идёт ПИЛОТНОЕ тестирование на кафедре.' }),
      card('b', { status: 'SCALED', description: 'Планируется выход на два месторождения.' }),
      card('c', { status: 'IMPLEMENTED', description: 'Модуль отчётов будет разработан позже.' }),
    ])).toEqual(['a', 'b', 'c'])
  })

  it('маркер на стадии «пилот» и «внедрено» без маркеров — не сигнал', () => {
    expect(stageTextMismatch([
      card('a', { status: 'PILOT', description: 'Пилотное внедрение в двух хозяйствах.' }),
      card('b', { status: 'IMPLEMENTED' }),
    ])).toEqual([])
  })
})

describe('duplicateDescriptions', () => {
  it('совпадение без учёта регистра и пробелов — одна группа', () => {
    expect(duplicateDescriptions([
      card('a', { description: TEXT }),
      card('b', { description: `  ${TEXT.toUpperCase()}  ` }),
      card('c', { description: TEXT.replace(/ /g, '   ') }),
      card('d'),
    ])).toEqual([['a', 'b', 'c']])
  })

  it('пустые описания и заглушка импорта не считаются одинаковым текстом', () => {
    expect(duplicateDescriptions([
      card('a', { description: '' }),
      card('b', { description: '' }),
      card('c', { description: 'Описание не указано' }),
      card('d', { description: 'Описание не указано' }),
    ])).toEqual([])
  })
})

describe('unfilledPlaceholders', () => {
  it('вставка «[уточните…]» — сигнал, в любом регистре', () => {
    expect(unfilledPlaceholders([
      card('a', { description: `${TEXT} Внедрено в [уточните подразделение].` }),
      card('b', { description: `${TEXT} [Уточните цифры].` }),
      card('c'),
    ])).toEqual(['a', 'b'])
  })
})

describe('queueAge', () => {
  const now = new Date('2026-11-30T12:00:00Z')
  const daysAgo = (days: number) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000)

  it('считает очередь, просроченные и самую старую карточку', () => {
    expect(queueAge([daysAgo(1), daysAgo(7.5), daysAgo(65.2), null], now))
      .toEqual({ total: 4, overWeek: 2, oldestDays: 65, undated: 1 })
  })

  it('ровно неделя — ещё не «дольше недели»', () => {
    expect(queueAge([daysAgo(7)], now).overWeek).toBe(0)
  })

  it('пустая очередь и очередь без дат', () => {
    expect(queueAge([], now)).toEqual({ total: 0, overWeek: 0, oldestDays: null, undated: 0 })
    expect(queueAge([null, null], now)).toEqual({ total: 2, overWeek: 0, oldestDays: null, undated: 2 })
  })
})

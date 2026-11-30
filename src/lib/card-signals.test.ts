import { describe, expect, it } from 'vitest'
import {
  duplicateDescriptions, sharedLinks, stageTextMismatch, unfilledPlaceholders, type SignalProject,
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

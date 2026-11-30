import { describe, expect, it } from 'vitest'
import { HELP, helpSetFor } from '@/lib/help-content'
import { MIN_DESCRIPTION_LENGTH } from '@/lib/project-completeness'

describe('help-content', () => {
  const all = Object.values(HELP).flat()

  it('у каждого вопроса и ответа есть оба языка', () => {
    for (const item of all) {
      expect(item.question.ru.trim(), item.id).not.toBe('')
      expect(item.question.kz.trim(), item.id).not.toBe('')
      expect(item.answer.ru.trim(), item.id).not.toBe('')
      expect(item.answer.kz.trim(), item.id).not.toBe('')
    }
  })

  it('у вуза — четыре обязательные темы из ТЗ', () => {
    const ids = HELP.university.map(item => item.id)
    expect(ids).toEqual(expect.arrayContaining(['kpi', 'confirmation', 'passport', 'stage']))
  })

  it('порог описания в ответах — из правила, а не своё число', () => {
    for (const id of ['kpi', 'confirmation']) {
      const item = all.find(x => x.id === id)!
      expect(item.answer.ru).toContain(`${MIN_DESCRIPTION_LENGTH} знаков`)
      expect(item.answer.kz).toContain(`${MIN_DESCRIPTION_LENGTH} таңба`)
    }
  })

  it('о панели «Проверка» рассказываем только администратору — другим она не открывается', () => {
    for (const [set, items] of Object.entries(HELP)) {
      expect(items.some(item => item.id === 'review'), set).toBe(set === 'admin')
    }
  })

  it('набор по роли; гостю справки нет', () => {
    expect(helpSetFor('UNIVERSITY_REP')).toBe('university')
    expect(helpSetFor('BUSINESS')).toBe('partner')
    expect(helpSetFor('ADMIN')).toBe('admin')
    expect(helpSetFor('EDITOR')).toBe('editor')
    expect(helpSetFor('VIEWER')).toBe('general')
    expect(helpSetFor(null)).toBeNull()
  })
})

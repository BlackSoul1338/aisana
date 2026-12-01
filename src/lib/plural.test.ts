import { describe, expect, it } from 'vitest'
import { plural, pluralUnit } from './plural'

describe('plural', () => {
  const forms = ['проект', 'проекта', 'проектов'] as const

  it('склоняет по последней цифре', () => {
    expect(plural(1, ...forms)).toBe('проект')
    expect(plural(21, ...forms)).toBe('проект')
    expect(plural(3, ...forms)).toBe('проекта')
    expect(plural(104, ...forms)).toBe('проекта')
    expect(plural(5, ...forms)).toBe('проектов')
    expect(plural(0, ...forms)).toBe('проектов')
  })

  it('11–14 — всегда множественное, в том числе в сотнях', () => {
    expect(plural(11, ...forms)).toBe('проектов')
    expect(plural(14, ...forms)).toBe('проектов')
    expect(plural(112, ...forms)).toBe('проектов')
  })
})

describe('pluralUnit', () => {
  it('ru — форма из словаря по числу', () => {
    expect(pluralUnit(1, 'ru', 'unitProject')).toBe('проект')
    expect(pluralUnit(2, 'ru', 'unitUniversity')).toBe('вуза')
    expect(pluralUnit(11, 'ru', 'unitSolution')).toBe('решений')
  })

  it('kz — одна форма при любом числе', () => {
    expect(pluralUnit(1, 'kz', 'unitProject')).toBe('жоба')
    expect(pluralUnit(5, 'kz', 'unitProject')).toBe('жоба')
    expect(pluralUnit(21, 'kz', 'unitUniversity')).toBe('ЖОО')
  })
})

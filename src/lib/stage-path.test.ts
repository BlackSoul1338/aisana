import { describe, expect, it } from 'vitest'
import { canSeeConfirmation, projectUpdateDetails, STAGES } from '@/lib/stage-path'

describe('canSeeConfirmation', () => {
  const uni = 'uni-1'

  it('администратор и представитель своего вуза видят отметку', () => {
    expect(canSeeConfirmation({ role: 'ADMIN' }, uni)).toBe(true)
    expect(canSeeConfirmation({ role: 'UNIVERSITY_REP', universityId: uni }, uni)).toBe(true)
  })

  it('представитель чужого вуза, редактор, наблюдатель и партнёр — нет', () => {
    expect(canSeeConfirmation({ role: 'UNIVERSITY_REP', universityId: 'uni-2' }, uni)).toBe(false)
    expect(canSeeConfirmation({ role: 'UNIVERSITY_REP', universityId: null }, uni)).toBe(false)
    expect(canSeeConfirmation({ role: 'EDITOR' }, uni)).toBe(false)
    expect(canSeeConfirmation({ role: 'VIEWER' }, uni)).toBe(false)
    expect(canSeeConfirmation({ role: 'BUSINESS', universityId: uni }, uni)).toBe(false)
  })
})

describe('projectUpdateDetails', () => {
  it('смена стадии пишется как «было → стало»', () => {
    expect(projectUpdateDetails('Чат-бот приёмной', 'PILOT', 'IMPLEMENTED'))
      .toBe('Чат-бот приёмной · status: PILOT → IMPLEMENTED')
  })

  it('без смены стадии — только название, как раньше', () => {
    expect(projectUpdateDetails('Чат-бот приёмной', 'PILOT', 'PILOT')).toBe('Чат-бот приёмной')
  })
})

describe('STAGES', () => {
  it('пять стадий от идеи до масштабирования', () => {
    expect(STAGES).toEqual(['IDEA', 'PROTOTYPE', 'PILOT', 'IMPLEMENTED', 'SCALED'])
  })
})

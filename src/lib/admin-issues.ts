import { cardChecklist, hasDemo, isConfirmed, type ChecklistInput } from '@/lib/card-checklist'

/**
 * Значения фильтра «Не заполнено» в списке проектов админки, которые считаются
 * правилами card-checklist по полям карточки (в where Prisma их не выразить).
 */
export const CARD_ISSUES = ['unconfirmed', 'nodemo', 'shortdesc'] as const
export type CardIssue = (typeof CARD_ISSUES)[number]

export function isCardIssue(value: string | undefined): value is CardIssue {
  return (CARD_ISSUES as readonly string[]).includes(value ?? '')
}

export function hasCardIssue(project: ChecklistInput, issue: CardIssue): boolean {
  if (issue === 'unconfirmed') return !isConfirmed(project)
  if (issue === 'nodemo') return !hasDemo(project)
  // Описание есть, но короче порога чек-листа; пустое описание — отдельный фильтр nodesc
  return cardChecklist(project).some(item => item.key === 'shortDescription')
}

const STALE_DAYS: Record<string, number> = { stale30: 30, stale60: 60, stale90: 90 }

/** «Не менялась больше N дней»: граница по updatedAt либо null для других значений. */
export function staleCutoff(issue: string | undefined, now: Date): Date | null {
  const days = STALE_DAYS[issue ?? '']
  return days ? new Date(now.getTime() - days * 24 * 60 * 60 * 1000) : null
}

/** Значение фильтра «Ждёт проверки дольше недели». */
export const WAITING_ISSUE = 'waiting7'

/** Граница по submittedAt: карточка отправлена на проверку раньше — ждёт дольше недели. */
export function waitingCutoff(now: Date): Date {
  return new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
}

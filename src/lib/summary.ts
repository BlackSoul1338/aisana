import { cardChecklist, isConfirmed, type ChecklistInput, type ChecklistItem } from '@/lib/card-checklist'
import { t, type Lang } from '@/lib/i18n'

/**
 * Сводка для руководителя и «что делать сейчас» для вуза.
 * Чистые функции: считают по уже загруженным карточкам, к базе не обращаются.
 */

export interface PortalSummary {
  published: number
  confirmed: number
  universitiesWithProjects: number
  waitingReview: number
  waitingOverWeek: number
  withoutDescription: number
  neverLoggedIn: number
  users: number
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? ''))

/** Что требует внимания: строки для блока на экране и для текста сводки. */
export function attentionLines(summary: PortalSummary, lang: Lang): string[] {
  return [
    summary.waitingOverWeek > 0 ? fill(t('summary', 'attWaiting', lang), { n: summary.waitingOverWeek }) : null,
    summary.withoutDescription > 0 ? fill(t('summary', 'attNoDescription', lang), { n: summary.withoutDescription }) : null,
    summary.neverLoggedIn > 0 ? fill(t('summary', 'attNeverLoggedIn', lang), { n: summary.neverLoggedIn, total: summary.users }) : null,
  ].filter((line): line is string => line !== null)
}

/** Текст сводки для вставки в мессенджер или письмо. */
export function summaryText(summary: PortalSummary, date: string, lang: Lang): string {
  const attention = attentionLines(summary, lang)
  return [
    fill(t('summary', 'textTitle', lang), { date }),
    fill(t('summary', 'textNumbers', lang), {
      published: summary.published,
      confirmed: summary.confirmed,
      universities: summary.universitiesWithProjects,
      waiting: summary.waitingReview,
    }),
    attention.length
      ? `${t('summary', 'attention', lang)}: ${attention.join('; ')}.`
      : `${t('summary', 'attention', lang)}: ${t('summary', 'attNothing', lang)}.`,
  ].join('\n')
}

export interface CabinetCard extends ChecklistInput {
  id: string
  title: string
  publication: string
}

/** Действие, которое вузу стоит сделать первым; тексты — в словаре cabinet.next_*. */
export type NextActionKind = 'description' | 'evidence' | 'place' | 'drafts' | 'shortDescription'

export interface Cabinet {
  total: number
  confirmed: number
  onReview: number
  drafts: number
  next: { kind: NextActionKind; count: number; href: string } | null
  /** Карточки, которым до полного набора обязательного не хватает одного пункта */
  nearest: { id: string; title: string; missing: ChecklistItem['key'] }[]
}

const NEXT_HREF: Record<NextActionKind, string> = {
  description: '/admin/projects?issue=nodesc',
  evidence: '/admin/projects?issue=unconfirmed',
  place: '/admin/projects?issue=noplace',
  drafts: '/admin/projects?publication=DRAFT',
  shortDescription: '/admin/projects?issue=shortdesc',
}

/**
 * Кабинет вуза: сколько карточек подтверждено и одно действие, которое даст
 * больше всего. Порядок — от того, без чего карточка не подтверждена, к желательному.
 * Правила те же, что у чек-листа карточки (lib/card-checklist).
 */
export function buildCabinet(projects: CabinetCard[]): Cabinet {
  const checked = projects.map(project => ({ project, items: cardChecklist(project) }))
  const required = (items: ChecklistItem[]) => items.filter(item => item.level === 'required')
  const withItem = (key: ChecklistItem['key'], level?: ChecklistItem['level']) =>
    checked.filter(card => card.items.some(item => item.key === key && (!level || item.level === level))).length

  const drafts = projects.filter(project => project.publication === 'DRAFT').length
  const counts: [NextActionKind, number][] = [
    ['description', withItem('description')],
    // «documents» с уровнем required — это «нет ни документа, ни демо»
    ['evidence', withItem('documents', 'required')],
    ['place', withItem('implementedAt')],
    ['drafts', drafts],
    ['shortDescription', withItem('shortDescription')],
  ]
  const first = counts.find(([, count]) => count > 0)

  const nearest = checked
    .filter(card => required(card.items).length === 1)
    .slice(0, 3)
    .map(card => ({ id: card.project.id, title: card.project.title, missing: required(card.items)[0].key }))

  return {
    total: projects.length,
    confirmed: projects.filter(project => isConfirmed(project)).length,
    onReview: projects.filter(project => project.publication === 'REVIEW').length,
    drafts,
    next: first ? { kind: first[0], count: first[1], href: NEXT_HREF[first[0]] } : null,
    nearest,
  }
}

import { STAGES } from '@/lib/stage-path'

/**
 * История карточки проекта для людей.
 *
 * Журнал аудита пишет технические записи («UPDATE project»). Здесь они
 * превращаются в события вида «стадия: пилот → внедрено» — без текста правок
 * и без почты того, кто менял. Модуль чистый: к базе не обращается и текст не
 * формирует — подписи берёт компонент из словаря по `kind`.
 */

/** Формат details задаёт projectUpdateDetails (lib/stage-path) и lib/publication-change. */
const STAGE_MARK = 'status: '
const PUBLICATION_MARK = 'публикация: '

export type HistoryKind =
  | 'created' | 'edited' | 'stage' | 'publication'
  | 'passportSet' | 'passportRemoved' | 'fileAdded'

/** Кто сделал: вуз или оператор портала. Имя и почта в историю не попадают. */
export type HistoryActor = 'university' | 'admin'

export interface AuditEntry {
  action: string
  entity: string
  details: string | null
  createdAt: Date
  userId: string | null
}

export interface HistoryLine {
  kind: HistoryKind
  /** Для stage и publication: откуда и куда (значения enum) */
  from?: string
  to?: string
  at: Date
  who: HistoryActor | null
}

function parseChange(details: string | null | undefined, mark: string): { from: string; to: string } | null {
  if (!details) return null
  // lastIndexOf: в названии проекта тоже может встретиться «status: »
  const at = details.lastIndexOf(mark)
  if (at < 0) return null
  const match = details.slice(at + mark.length).match(/^([A-Z_]+) → ([A-Z_]+)$/)
  return match ? { from: match[1], to: match[2] } : null
}

/** Переход между стадиями; запись с неизвестными значениями — не смена стадии. */
export function parseStageChange(details: string | null | undefined) {
  const change = parseChange(details, STAGE_MARK)
  const known = (value: string) => (STAGES as readonly string[]).includes(value)
  return change && known(change.from) && known(change.to) ? change : null
}

export function parsePublicationChange(details: string | null | undefined) {
  return parseChange(details, PUBLICATION_MARK)
}

/** Роль автора записи → «вуз» или «администратор». */
export function historyActor(role: string): HistoryActor {
  return role === 'UNIVERSITY_REP' ? 'university' : 'admin'
}

/** Одна запись журнала → событие истории. null — запись к истории карточки не относится. */
export function describeAudit(entry: AuditEntry, actors: Record<string, HistoryActor> = {}): HistoryLine | null {
  const who = entry.userId ? actors[entry.userId] ?? null : null
  const line = (kind: HistoryKind, change?: { from: string; to: string }): HistoryLine =>
    ({ kind, ...(change ?? {}), at: entry.createdAt, who })

  if (entry.entity === 'project') {
    if (entry.action === 'CREATE') return line('created')
    if (entry.action === 'UPDATE') {
      const publication = parsePublicationChange(entry.details)
      if (publication) return line('publication', publication)
      const stage = parseStageChange(entry.details)
      if (stage) return line('stage', stage)
      return line('edited')
    }
    return null
  }

  if (entry.entity === 'passport') {
    return line(entry.action === 'UPDATE' && entry.details === 'установлен' ? 'passportSet' : 'passportRemoved')
  }

  if (entry.entity === 'project_file' && entry.action === 'CREATE') return line('fileAdded')

  return null
}

const sameEvent = (a: HistoryLine, b: HistoryLine) =>
  a.kind === b.kind && a.from === b.from && a.to === b.to && a.who === b.who &&
  a.at.toDateString() === b.at.toDateString()

/** Подряд идущие одинаковые события одного дня схлопываются в одну строку со счётчиком. */
export function collapseHistory(lines: HistoryLine[]): (HistoryLine & { count: number })[] {
  const result: (HistoryLine & { count: number })[] = []
  for (const line of lines) {
    const last = result[result.length - 1]
    if (last && sameEvent(last, line)) last.count += 1
    else result.push({ ...line, count: 1 })
  }
  return result
}

export interface StageMark {
  at: Date
  who: HistoryActor | null
}

/**
 * Когда и кем проект переведён на каждую стадию. Записи идут от новых к старым,
 * поэтому для стадии берётся последний переход на неё. Отметки есть только у
 * переходов, записанных в журнале: у карточек, заполненных раньше, их нет.
 */
export function stageMarks(entries: AuditEntry[], actors: Record<string, HistoryActor> = {}): Partial<Record<string, StageMark>> {
  const marks: Partial<Record<string, StageMark>> = {}
  for (const entry of entries) {
    if (entry.entity !== 'project' || entry.action !== 'UPDATE') continue
    const change = parseStageChange(entry.details)
    if (!change) continue
    if (!marks[change.to]) {
      marks[change.to] = { at: entry.createdAt, who: entry.userId ? actors[entry.userId] ?? null : null }
    }
  }
  return marks
}

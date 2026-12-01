import { isDeployedStatus, isDescriptionEmpty } from '@/lib/project-completeness'

/**
 * Сигналы формально заполненных карточек для панели «Проверка».
 *
 * Сигнал ничего не меняет в карточке и не снимает подтверждение: это только
 * список на просмотр администратору. Правила неоднозначных мест: регистр и
 * завершающий «/» у ссылок не важны, у текста не важны регистр и пробелы,
 * пустые описания в «одинаковый текст» не входят.
 */

export interface SignalProject {
  id: string
  status: string
  description: string | null
  files: { url: string | null }[]
}

/** Маркеры плана в описании, которое заявлено как «внедрено» или «масштабировано». */
export const STAGE_TEXT_MARKERS = ['пилотн', 'планируется', 'будет разработ'] as const

/** Незаполненная вставка из шаблона описания. */
export const PLACEHOLDER_MARKER = '[уточните'

export function normalizeUrl(url: string): string {
  return url.trim().toLowerCase().replace(/\/+$/, '')
}

export function normalizeText(text: string): string {
  return text.replace(/\s+/g, ' ').trim().toLowerCase()
}

/** Один адрес из project_files у двух и более карточек: адрес и id карточек. */
export function sharedLinks(projects: SignalProject[]): { url: string; projectIds: string[] }[] {
  const byUrl = new Map<string, Set<string>>()
  for (const project of projects) {
    for (const file of project.files) {
      const url = normalizeUrl(file.url ?? '')
      if (!url) continue
      if (!byUrl.has(url)) byUrl.set(url, new Set())
      byUrl.get(url)!.add(project.id)
    }
  }
  return [...byUrl]
    .filter(([, ids]) => ids.size >= 2)
    .map(([url, ids]) => ({ url, projectIds: [...ids] }))
}

/** Стадия «внедрено»/«масштабировано», а в описании — пилот или планы. */
export function stageTextMismatch(projects: SignalProject[]): string[] {
  return projects
    .filter(project => {
      if (!isDeployedStatus(project.status)) return false
      const text = (project.description ?? '').toLowerCase()
      return STAGE_TEXT_MARKERS.some(marker => text.includes(marker))
    })
    .map(project => project.id)
}

/** Группы карточек с одинаковым описанием (без учёта регистра и пробелов). */
export function duplicateDescriptions(projects: SignalProject[]): string[][] {
  const byText = new Map<string, string[]>()
  for (const project of projects) {
    if (isDescriptionEmpty(project.description)) continue
    const text = normalizeText(project.description ?? '')
    byText.set(text, [...(byText.get(text) ?? []), project.id])
  }
  return [...byText.values()].filter(ids => ids.length >= 2)
}

/** В описании осталась вставка «[уточните…]». */
export function unfilledPlaceholders(projects: SignalProject[]): string[] {
  return projects
    .filter(project => (project.description ?? '').toLowerCase().includes(PLACEHOLDER_MARKER))
    .map(project => project.id)
}

export interface QueueAge {
  total: number
  /** Ждут дольше недели */
  overWeek: number
  /** Сколько полных дней ждёт самая старая карточка; null — очередь пуста или дат нет */
  oldestDays: number | null
  /** На проверке без даты отправки: поданы до появления поля submittedAt */
  undated: number
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Сколько карточек ждёт проверки и как давно. Граница недели — та же, что у фильтра waiting7. */
export function queueAge(submittedAt: (Date | null)[], now: Date = new Date()): QueueAge {
  const waited = submittedAt
    .filter((date): date is Date => date !== null)
    .map(date => now.getTime() - date.getTime())
  return {
    total: submittedAt.length,
    overWeek: waited.filter(ms => ms > 7 * DAY_MS).length,
    oldestDays: waited.length ? Math.floor(Math.max(...waited) / DAY_MS) : null,
    undated: submittedAt.length - waited.length,
  }
}

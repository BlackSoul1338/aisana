import type { ProjectStatus, UserRole } from '@prisma/client'

/** Стадии в порядке пути проекта: от идеи до масштабирования. */
export const STAGES: readonly ProjectStatus[] = ['IDEA', 'PROTOTYPE', 'PILOT', 'IMPLEMENTED', 'SCALED']

/**
 * Кто видит отметку «Подтверждено» и список недостающего: администратор и
 * представитель вуза-владельца (решение по умолчанию из ТЗ). Остальным в HTML
 * не уходит ничего о подтверждении — «нет» у чужой карточки читалось бы как оценка.
 */
export function canSeeConfirmation(
  user: { role: UserRole | string; universityId?: string | null },
  projectUniversityId: string,
): boolean {
  if (user.role === 'ADMIN') return true
  return user.role === 'UNIVERSITY_REP' && user.universityId === projectUniversityId
}

/**
 * details записи журнала об изменении карточки. При смене стадии к названию
 * добавляется «status: PILOT → IMPLEMENTED», чтобы по журналу восстанавливалась
 * история стадий; без смены — только название, как раньше.
 */
export function projectUpdateDetails(
  title: string,
  from: ProjectStatus | string,
  to: ProjectStatus | string,
): string {
  return from === to ? title : `${title} · status: ${from} → ${to}`
}

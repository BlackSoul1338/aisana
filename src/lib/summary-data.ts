import { unstable_cache } from 'next/cache'
import { PublicationStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { isConfirmed } from '@/lib/card-checklist'
import { isDescriptionEmpty } from '@/lib/project-completeness'
import { queueAge } from '@/lib/card-signals'
import { buildCabinet, type Cabinet, type PortalSummary } from '@/lib/summary'

/** Поля, по которым считаются чек-лист и подтверждение (lib/card-checklist). */
const CHECKLIST_FIELDS = {
  description: true, impact: true, results: true, status: true, implementedAt: true, leadName: true,
  agentPassportPdf: true, presentationPdf: true, presentationPptx: true, videoUrl: true,
  files: { select: { type: true, url: true } },
} as const

export interface PortalSummaryData {
  summary: PortalSummary
  /** Успешные ответы ИИ-модели за последние сутки */
  aiAnswers: number
  generatedAt: string
}

/**
 * Сводка по порталу для администратора и редактора. Результат держится пять
 * минут: «Обзор» открывают часто, а цифры меняются редко.
 */
export const loadPortalSummary = unstable_cache(async (): Promise<PortalSummaryData> => {
  const [published, waiting, users, neverLoggedIn, aiAnswers] = await Promise.all([
    prisma.project.findMany({
      where: { publication: PublicationStatus.PUBLISHED },
      select: { universityId: true, ...CHECKLIST_FIELDS },
    }),
    prisma.project.findMany({ where: { publication: PublicationStatus.REVIEW }, select: { submittedAt: true } }),
    prisma.user.count(),
    prisma.user.count({ where: { lastLoginAt: null } }),
    // Каждая запись кэша — один успешный ответ модели; отказы по квоте сюда не попадают
    prisma.llmCache.count({ where: { createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) } } }),
  ])
  const queue = queueAge(waiting.map(item => item.submittedAt))

  return {
    summary: {
      published: published.length,
      confirmed: published.filter(project => isConfirmed(project)).length,
      universitiesWithProjects: new Set(published.map(project => project.universityId)).size,
      waitingReview: queue.total,
      waitingOverWeek: queue.overWeek,
      withoutDescription: published.filter(project => isDescriptionEmpty(project.description)).length,
      neverLoggedIn,
      users,
    },
    aiAnswers,
    generatedAt: new Date().toISOString(),
  }
}, ['portal-summary'], { revalidate: 300 })

/** Кабинет вуза: считается по всем его карточкам, включая черновики. */
export async function loadCabinet(universityId: string): Promise<Cabinet> {
  const projects = await prisma.project.findMany({
    where: { universityId },
    select: { id: true, title: true, publication: true, ...CHECKLIST_FIELDS },
    orderBy: { updatedAt: 'desc' },
  })
  return buildCabinet(projects)
}

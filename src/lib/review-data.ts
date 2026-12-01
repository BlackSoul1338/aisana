import { unstable_cache } from 'next/cache'
import { PublicationStatus } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { PUBLISHED_ONLY } from '@/lib/publication'
import {
  duplicateDescriptions, queueAge, sharedLinks, stageTextMismatch, unfilledPlaceholders,
} from '@/lib/card-signals'

/**
 * Данные панели «Проверка»: сигналы по опубликованным карточкам и возраст
 * очереди модерации. Одна выборка на страницу и на выгрузку в Excel —
 * тяжёлая, поэтому результат держится 5 минут.
 */
export const loadReviewSignals = unstable_cache(async () => {
  const [projects, waiting] = await Promise.all([
    prisma.project.findMany({
      where: PUBLISHED_ONLY,
      select: {
        id: true, title: true, status: true, description: true,
        university: { select: { name: true, shortName: true } },
        files: { select: { url: true } },
      },
      orderBy: { title: 'asc' },
    }),
    prisma.project.findMany({
      where: { publication: PublicationStatus.REVIEW },
      select: { submittedAt: true },
    }),
  ])
  const cards = Object.fromEntries(projects.map(project => [project.id, {
    title: project.title,
    university: project.university.shortName || project.university.name,
    status: project.status,
  }]))
  return {
    cards,
    sharedLinks: sharedLinks(projects),
    stageText: stageTextMismatch(projects),
    duplicates: duplicateDescriptions(projects),
    placeholders: unfilledPlaceholders(projects),
    // unstable_cache сериализует результат: даты приходят строками, поэтому считаем здесь
    queue: queueAge(waiting.map(item => item.submittedAt)),
  }
}, ['admin-review-signals'], { revalidate: 300 })

export type ReviewSignals = Awaited<ReturnType<typeof loadReviewSignals>>

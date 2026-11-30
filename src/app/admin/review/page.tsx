export const dynamic = 'force-dynamic'

import Link from 'next/link'
import { unstable_cache } from 'next/cache'
import { UserRole } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import { requireRole } from '@/lib/auth'
import { PUBLISHED_ONLY } from '@/lib/publication'
import { t, type Lang } from '@/lib/i18n'
import { getRequestLang } from '@/lib/i18n-server'
import { duplicateDescriptions, sharedLinks, stageTextMismatch, unfilledPlaceholders } from '@/lib/card-signals'

// Сигналы по всем опубликованным карточкам — тяжёлая выборка, кэшируем на 5 минут
const loadSignals = unstable_cache(async () => {
  const projects = await prisma.project.findMany({
    where: PUBLISHED_ONLY,
    select: {
      id: true, title: true, status: true, description: true,
      university: { select: { name: true, shortName: true } },
      files: { select: { url: true } },
    },
    orderBy: { title: 'asc' },
  })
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
  }
}, ['admin-review-signals'], { revalidate: 300 })

type Cards = Awaited<ReturnType<typeof loadSignals>>['cards']

function CardLinks({ ids, cards, lang }: { ids: string[]; cards: Cards; lang: Lang }) {
  return (
    <ul className="space-y-1">
      {ids.map(id => (
        <li key={id} className="flex flex-wrap items-baseline gap-x-2 text-sm">
          <Link href={`/projects/${id}`} className="font-medium text-blue-600 hover:underline">{cards[id].title}</Link>
          <span className="text-xs text-slate-500">{cards[id].university} · {t('status', cards[id].status, lang)}</span>
        </li>
      ))}
    </ul>
  )
}

function Signal({ title, rule, count, children }: { title: string; rule: string; count: string; children: React.ReactNode }) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold text-slate-800">{title}</h2>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{count}</span>
      </div>
      <p className="mt-1 mb-4 text-xs text-slate-500">{rule}</p>
      {children}
    </section>
  )
}

export default async function ReviewPage() {
  await requireRole([UserRole.ADMIN], '/admin/review')
  const lang = await getRequestLang()
  const signals = await loadSignals()
  const { cards } = signals

  const sharedCards = new Set(signals.sharedLinks.flatMap(link => link.projectIds)).size
  const duplicateCards = signals.duplicates.reduce((sum, group) => sum + group.length, 0)
  const cardsLabel = (n: number) => t('review', 'cards', lang).replace('{n}', String(n))
  const none = <p className="text-sm text-slate-500">{t('review', 'none', lang)}</p>

  return (
    <div>
      <h1 className="text-xl font-bold text-slate-800">{t('review', 'title', lang)}</h1>
      <p className="mt-1 mb-6 text-sm text-slate-500">{t('review', 'intro', lang)}</p>

      <div className="space-y-4">
        <Signal
          title={t('review', 'sharedTitle', lang)}
          rule={t('review', 'sharedRule', lang)}
          count={`${t('review', 'links', lang).replace('{n}', String(signals.sharedLinks.length))} · ${cardsLabel(sharedCards)}`}
        >
          {signals.sharedLinks.length === 0 ? none : (
            <div className="space-y-4">
              {signals.sharedLinks.map(link => (
                <div key={link.url}>
                  <p className="mb-1.5 break-all font-mono text-xs text-slate-600">{link.url}</p>
                  <CardLinks ids={link.projectIds} cards={cards} lang={lang} />
                </div>
              ))}
            </div>
          )}
        </Signal>

        <Signal title={t('review', 'stageTitle', lang)} rule={t('review', 'stageRule', lang)} count={cardsLabel(signals.stageText.length)}>
          {signals.stageText.length === 0 ? none : <CardLinks ids={signals.stageText} cards={cards} lang={lang} />}
        </Signal>

        <Signal
          title={t('review', 'duplicateTitle', lang)}
          rule={t('review', 'duplicateRule', lang)}
          count={`${t('review', 'groups', lang).replace('{n}', String(signals.duplicates.length))} · ${cardsLabel(duplicateCards)}`}
        >
          {signals.duplicates.length === 0 ? none : (
            <div className="space-y-4">
              {signals.duplicates.map(group => (
                <div key={group[0]} className="border-l-2 border-slate-200 pl-3">
                  <CardLinks ids={group} cards={cards} lang={lang} />
                </div>
              ))}
            </div>
          )}
        </Signal>

        <Signal title={t('review', 'placeholderTitle', lang)} rule={t('review', 'placeholderRule', lang)} count={cardsLabel(signals.placeholders.length)}>
          {signals.placeholders.length === 0 ? none : <CardLinks ids={signals.placeholders} cards={cards} lang={lang} />}
        </Signal>
      </div>
    </div>
  )
}

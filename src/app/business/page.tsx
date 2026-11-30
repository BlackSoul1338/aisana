import { Suspense } from 'react'
import Link from 'next/link'
import { UserRole } from '@prisma/client'
import { Building2, FileText, Loader2, MapPin, PlayCircle, Sparkles } from 'lucide-react'
import { requireRole } from '@/lib/auth'
import { loadShowcase, logPartnerSearch, matchShowcaseForTask, topicCounts, type ShowcaseItem } from '@/lib/business'
import { TOPIC_BY_ID, type TopicId } from '@/lib/search/taxonomy'
import { industryLabel } from '@/lib/industries'
import { StatusBadge } from '@/components/ui/status-badge'
import { ShowcaseSearchForm } from '@/components/business/ShowcaseSearchForm'
import { t, type Lang } from '@/lib/i18n'
import { getRequestLang } from '@/lib/i18n-server'

const PAGE_SIZE = 24

/** Короче этого — не описание задачи: ИИ нечего подбирать, показываем обычный поиск. */
const MIN_TASK_LENGTH = 12

const PARTNER_ROLES = [UserRole.BUSINESS, UserRole.ADMIN, UserRole.EDITOR]

type Params = { q?: string; topic?: string; industry?: string; status?: string; all?: string; page?: string; ai?: string }

const topicLabel = (topic: string, lang: Lang) => {
  const entry = TOPIC_BY_ID.get(topic as TopicId)
  return (lang === 'kz' ? entry?.labelKz : entry?.label) ?? topic
}

function SolutionCard({ project, lang, fit, reason }: { project: ShowcaseItem; lang: Lang; fit?: 'direct' | 'adaptable' | null; reason?: string }) {
  // Стадия языком партнёра: чего ждать от решения на каждой
  const stageHint = t('partner', `stage${project.status}`, lang)
  return (
    <Link href={`/projects/${project.id}`}
      className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-blue-300 hover:shadow-md">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <StatusBadge status={project.status} size="sm" />
        {fit === 'direct' && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700">{t('partner', 'fitDirect', lang)}</span>}
        {fit === 'adaptable' && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">{t('partner', 'fitAdaptable', lang)}</span>}
        {!fit && project.industry && (
          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">{industryLabel(project.industry, lang)}</span>
        )}
        {!fit && !project.industry && project.topics.slice(0, 2).map(({ topic }) => (
          <span key={topic} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{topicLabel(topic, lang)}</span>
        ))}
      </div>
      <h3 className="mb-2 line-clamp-2 text-sm font-semibold leading-snug text-slate-800 group-hover:text-blue-600">{project.title}</h3>
      {reason ? (
        <p className="mb-3 rounded-lg bg-violet-50 px-3 py-2 text-xs leading-relaxed text-slate-700">
          <Sparkles size={11} className="mr-1 inline text-violet-500" />{reason}
        </p>
      ) : (
        <p className="mb-3 line-clamp-3 text-xs leading-relaxed text-slate-500">{project.description}</p>
      )}
      <div className="mt-auto space-y-1.5 text-xs text-slate-500">
        <p className="flex items-center gap-1.5"><Building2 size={12} className="text-slate-400" /> {project.university.shortName || project.university.name}</p>
        <p className="text-slate-400">{stageHint}</p>
        {project.implementedAt && (
          <p className="flex items-start gap-1.5"><MapPin size={12} className="mt-0.5 shrink-0 text-slate-400" /> <span className="line-clamp-1">{t('partner', 'implementedAt', lang).replace('{place}', project.implementedAt)}</span></p>
        )}
        <p className="flex flex-wrap gap-3 pt-1">
          {project.hasDocuments && <span className="inline-flex items-center gap-1 text-emerald-700"><FileText size={12} /> {t('partner', 'documents', lang)}</span>}
          {project.hasDemo && <span className="inline-flex items-center gap-1 text-emerald-700"><PlayCircle size={12} /> {t('partner', 'demo', lang)}</span>}
        </p>
      </div>
    </Link>
  )
}

/** Заготовка на время загрузки: те же блоки, что и у результатов, без данных. */
function ResultsSkeleton({ lang }: { lang: Lang }) {
  return (
    <div aria-busy="true" aria-label={t('partner', 'loadingSolutions', lang)}>
      <div className="mb-4 h-5 w-64 animate-pulse rounded bg-slate-200" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: 6 }, (_, at) => (
          <div key={at} className="h-48 animate-pulse rounded-xl border border-slate-200 bg-white p-5">
            <div className="mb-3 h-4 w-24 rounded bg-slate-100" />
            <div className="mb-2 h-4 w-3/4 rounded bg-slate-100" />
            <div className="mb-1 h-3 w-full rounded bg-slate-100" />
            <div className="h-3 w-5/6 rounded bg-slate-100" />
          </div>
        ))}
      </div>
    </div>
  )
}

/** Подбор под задачу: грузится отдельно, чтобы ответ ИИ не задерживал остальное. */
async function TaskPicks({ task, lang }: { task: string; lang: Lang }) {
  await requireRole(PARTNER_ROLES, '/business')
  const { ai, picks, candidates } = await matchShowcaseForTask(task)
  const requestHref = `/business/requests/new?description=${encodeURIComponent(task.slice(0, 1500))}`

  return (
    <section className="mb-8">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Sparkles size={16} className="text-violet-500" />
        <h2 className="font-semibold text-slate-800">{t('partner', 'picksTitle', lang)}</h2>
        <span className="text-xs text-slate-400">
          {ai ? t('partner', 'picksAi', lang).replace('{n}', String(candidates)) : t('partner', 'picksNoAi', lang)}
        </span>
      </div>

      {picks.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          {t('partner', 'picksNone', lang)}{' '}
          <Link href={requestHref} className="font-medium text-blue-600 hover:underline">{t('partner', 'publishTask', lang)}</Link>
          {' '}{t('partner', 'picksNoneTail', lang)}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {picks.map(pick => <SolutionCard key={pick.project.id} project={pick.project} lang={lang} fit={pick.fit} reason={pick.reason} />)}
          </div>
          <p className="mt-3 text-sm text-slate-500">
            {t('partner', 'picksNotIt', lang)}{' '}
            <Link href={requestHref} className="font-medium text-blue-600 hover:underline">{t('partner', 'publishTask', lang)}</Link>
            {' '}{t('partner', 'picksNotItTail', lang)}
          </p>
        </>
      )}
    </section>
  )
}

/** Результаты витрины: список решений, направления и страницы. */
async function Results({ params, query, withAi, lang }: { params: Params; query: string; withAi: boolean; lang: Lang }) {
  const user = await requireRole(PARTNER_ROLES, '/business')
  const all = params.all === '1'

  // Счётчики направлений считаем по витрине без фильтра направления,
  // иначе после выбора одного остальные исчезли бы из списка
  const [projects, unfiltered] = await Promise.all([
    loadShowcase({ q: query, topic: params.topic, industry: params.industry, status: params.status, all }),
    params.topic ? loadShowcase({ q: query, industry: params.industry, status: params.status, all }) : null,
  ])
  const topics = topicCounts(unfiltered ?? projects)

  // Что ищут партнёры и сколько находят — «карта спроса» для вузов и министерства.
  // Пишем только поиски самих партнёров и только с первой страницы.
  if (query && user.role === UserRole.BUSINESS && !params.page) {
    await logPartnerSearch(user, { query, topic: params.topic, withAi, results: projects.length })
  }

  const page = Math.max(1, parseInt(params.page || '1', 10) || 1)
  const totalPages = Math.max(1, Math.ceil(projects.length / PAGE_SIZE))
  const shown = projects.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const href = (changes: Record<string, string | undefined>) => {
    const next = new URLSearchParams()
    // Подбор с ИИ не переносим в ссылки фильтров и страниц: он запускается только кнопкой
    for (const [key, value] of Object.entries({ ...params, page: undefined, ai: undefined, ...changes })) if (value) next.set(key, value)
    const text = next.toString()
    return text ? `/business?${text}` : '/business'
  }

  const chip = (active: boolean) =>
    `rounded-full border px-3 py-1 text-xs transition-colors ${active ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h2 className="font-semibold text-slate-800">{t('partner', query ? 'allResults' : 'allSolutions', lang)}</h2>
        <span className="text-sm text-slate-500">{projects.length}</span>
        <span className="text-xs text-slate-400">{t('partner', 'resultsNote', lang)}</span>
      </div>

      {topics.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-1.5">
          <Link href={href({ topic: undefined })} className={chip(!params.topic)}>{t('partner', 'allTopics', lang)}</Link>
          {topics.map(({ topic, count }) => (
            <Link key={topic} href={href({ topic })} className={chip(params.topic === topic)}>
              {topicLabel(topic, lang)} <span className="text-slate-400">{count}</span>
            </Link>
          ))}
        </div>
      )}

      {shown.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          {t('partner', 'emptyFilters', lang)}{' '}
          {!all && <><Link href={href({ all: '1' })} className="font-medium text-blue-600 hover:underline">{t('partner', 'showIdeas', lang)}</Link> {t('partner', 'or', lang)} </>}
          <Link href={`/business/requests/new${query ? `?description=${encodeURIComponent(query)}` : ''}`} className="font-medium text-blue-600 hover:underline">{t('partner', 'publishTaskLower', lang)}</Link>
          {' '}{t('partner', 'emptyTail', lang)}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {shown.map(project => <SolutionCard key={project.id} project={project} lang={lang} />)}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3 text-sm">
          {page > 1 && <Link href={href({ page: page > 2 ? String(page - 1) : undefined })} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-600 hover:border-blue-300">{t('partner', 'prev', lang)}</Link>}
          <span className="text-slate-500">{t('partner', 'pageOf', lang).replace('{page}', String(page)).replace('{total}', String(totalPages))}</span>
          {page < totalPages && <Link href={href({ page: String(page + 1) })} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-600 hover:border-blue-300">{t('partner', 'next', lang)}</Link>}
        </div>
      )}
    </>
  )
}

/**
 * Витрина решений для партнёра: опубликованные проекты вузов, у которых есть
 * описание и подтверждение (документ или демо). По умолчанию — от стадии «Пилот».
 * Витрина и поиск по словам работают без ИИ. Подбор с ИИ — отдельной кнопкой.
 *
 * Страница отдаёт форму сразу, а результаты и подбор с ИИ подгружаются под
 * ней каждый в своём блоке: поиск не закрывает экран общей заставкой.
 * Роль проверяют сами блоки с данными — в форме данных нет.
 */
export default async function ShowcasePage({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams
  const lang = await getRequestLang()
  const query = (params.q ?? '').trim()
  // Подбор с ИИ — только по отдельной кнопке: обычный поиск и витрина работают без него
  const withAi = params.ai === '1' && query.length >= MIN_TASK_LENGTH
  const tooShortForAi = params.ai === '1' && query.length < MIN_TASK_LENGTH
  const firstPage = !params.page || params.page === '1'
  // Смена условий поиска заново показывает заготовку вместо старых результатов
  const searchKey = JSON.stringify([query, params.topic, params.industry, params.status, params.all, params.page])

  return (
    <div>
      <ShowcaseSearchForm
        key={JSON.stringify([query, params.industry, params.status, params.all, params.topic])}
        query={query}
        industry={params.industry || ''}
        status={params.status || ''}
        all={params.all === '1'}
        topic={params.topic || ''}
      />

      {tooShortForAi && (
        <p className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t('partner', 'aiTooShort', lang)}
        </p>
      )}

      {withAi && firstPage && (
        <Suspense key={`ai:${query}`} fallback={
          <div className="mb-8 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            <Loader2 size={16} className="animate-spin text-violet-500" /> {t('partner', 'aiLoading', lang)}
          </div>
        }>
          <TaskPicks task={query} lang={lang} />
        </Suspense>
      )}

      <Suspense key={searchKey} fallback={<ResultsSkeleton lang={lang} />}>
        <Results params={params} query={query} withAi={withAi} lang={lang} />
      </Suspense>
    </div>
  )
}

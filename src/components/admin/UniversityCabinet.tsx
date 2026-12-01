import Link from 'next/link'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { t, type Lang } from '@/lib/i18n'
import type { Cabinet } from '@/lib/summary'

/** Кабинет вуза на «Обзоре»: счётчики и одно действие, которое стоит сделать сейчас. */
export function UniversityCabinet({ cabinet, lang }: { cabinet: Cabinet; lang: Lang }) {
  const tiles = [
    { label: t('cabinet', 'cards', lang), value: cabinet.total, href: '/admin/projects' },
    { label: t('cabinet', 'confirmed', lang), value: cabinet.confirmed, href: '/admin/projects?issue=unconfirmed', hint: t('summary', 'openUnconfirmed', lang) },
    { label: t('cabinet', 'onReview', lang), value: cabinet.onReview, href: '/admin/projects?publication=REVIEW' },
    { label: t('cabinet', 'drafts', lang), value: cabinet.drafts, href: '/admin/projects?publication=DRAFT' },
  ]
  // Подпись недостающего пункта: «documents» у обязательного — это «нет ни документа, ни демо»
  const missingLabel = (key: string) => t('cabinet', key === 'documents' ? 'missing_evidence' : `missing_${key}`, lang)

  return (
    <section className="mb-8" aria-label={t('cabinet', 'title', lang)}>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-4">
        {tiles.map(tile => (
          <Link key={tile.label} href={tile.href} title={tile.hint} className="rounded-xl border border-slate-200 bg-white p-3 transition-colors hover:border-slate-300 sm:p-4">
            <div className="text-2xl font-bold text-slate-800">{tile.value}</div>
            <div className="text-xs text-slate-500">{tile.label}</div>
          </Link>
        ))}
      </div>

      {cabinet.next ? (
        <Link href={cabinet.next.href} className="block rounded-xl border border-blue-300 bg-blue-50 p-5 transition-colors hover:bg-blue-100">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-blue-600">{t('cabinet', 'nextTitle', lang)}</p>
          <p className="mt-1 text-lg font-semibold leading-snug text-slate-800">
            {t('cabinet', `next_${cabinet.next.kind}`, lang).replace('{n}', String(cabinet.next.count))}
          </p>
          <p className="mt-1 text-sm text-slate-600">{t('cabinet', `note_${cabinet.next.kind}`, lang)}</p>
          <span className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-sm font-medium text-white">
            {t('cabinet', 'open', lang)} <ArrowRight size={14} />
          </span>
        </Link>
      ) : cabinet.total > 0 ? (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-700">
          <CheckCircle2 size={18} className="shrink-0" />
          {t('cabinet', 'allDone', lang)}
        </div>
      ) : null}

      {cabinet.nearest.length > 0 && (
        <div className="mt-3 rounded-xl border border-slate-200 bg-white p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('cabinet', 'nearest', lang)}</p>
          <ul className="divide-y divide-slate-100">
            {cabinet.nearest.map(card => (
              <li key={card.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 py-2 text-sm">
                <Link href={`/admin/projects/${card.id}/edit`} className="min-w-0 truncate font-medium text-slate-700 hover:text-blue-600">
                  {card.title}
                </Link>
                <span className="shrink-0 text-xs text-slate-500">{t('cabinet', 'needs', lang)}: {missingLabel(card.missing)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

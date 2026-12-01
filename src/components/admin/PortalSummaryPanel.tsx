import Link from 'next/link'
import { t, type Lang } from '@/lib/i18n'
import { attentionLines, summaryText } from '@/lib/summary'
import type { PortalSummaryData } from '@/lib/summary-data'
import { formatDate, formatDateTime } from '@/lib/datetime'
import { MIN_DESCRIPTION_LENGTH } from '@/lib/project-completeness'
import { CopySummaryButton } from '@/components/admin/CopySummaryButton'

/**
 * Сводка для руководителя на «Обзоре»: главные цифры, что требует внимания и
 * текст для пересылки. Распределение по стадиям здесь не дублируется — оно на
 * публичном дашборде.
 */
export function PortalSummaryPanel({ data, lang }: { data: PortalSummaryData; lang: Lang }) {
  const { summary } = data
  const generated = new Date(data.generatedAt)
  const text = summaryText(summary, formatDate(generated), lang)
  const attention = attentionLines(summary, lang)
  const confirmedShare = summary.published ? Math.round((summary.confirmed / summary.published) * 100) : 0

  const tiles = [
    { label: t('summary', 'published', lang), value: summary.published, href: '/admin/projects?publication=PUBLISHED' },
    {
      label: `${t('summary', 'confirmed', lang)} · ${confirmedShare}%`,
      value: summary.confirmed,
      href: '/admin/projects?publication=PUBLISHED&issue=unconfirmed',
      hint: t('summary', 'openUnconfirmed', lang),
    },
    { label: t('summary', 'waitingOverWeek', lang), value: summary.waitingOverWeek, href: '/admin/projects?issue=waiting7&sort=submitted' },
    { label: t('summary', 'universities', lang), value: summary.universitiesWithProjects, href: '/admin/universities' },
  ]

  return (
    <section className="mb-8 rounded-xl border border-slate-200 bg-white p-5" aria-label={t('summary', 'title', lang)}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold text-slate-700">{t('summary', 'title', lang)}</h2>
          <p className="text-xs text-slate-400">
            {t('summary', 'generated', lang).replace('{date}', formatDateTime(generated))}
          </p>
        </div>
        <CopySummaryButton
          text={text}
          labels={{
            copy: t('summary', 'copy', lang),
            copied: t('summary', 'copied', lang),
            manual: t('summary', 'copyManual', lang),
          }}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tiles.map(tile => (
          <Link key={tile.label} href={tile.href} title={tile.hint} className="rounded-lg bg-slate-50 p-3 transition-colors hover:bg-slate-100">
            <div className="text-2xl font-bold text-slate-800">{tile.value}</div>
            <div className="text-xs text-slate-500">{tile.label}</div>
          </Link>
        ))}
      </div>

      {attention.length > 0 && (
        <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <p className="mb-1 font-medium">{t('summary', 'attention', lang)}</p>
          <ul className="space-y-0.5 text-xs">
            {attention.map(line => <li key={line} className="first-letter:uppercase">{line}</li>)}
          </ul>
        </div>
      )}

      <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span className="font-medium text-slate-700">{t('summary', 'aiAnswers', lang)}: {data.aiAnswers}.</span>{' '}
        {t('summary', 'aiHint', lang)}
      </p>

      <details className="mt-4 text-xs text-slate-500">
        <summary className="cursor-pointer text-slate-600">{t('summary', 'howToRead', lang)}</summary>
        <div className="mt-2 space-y-1.5 leading-relaxed">
          <p>{t('summary', 'readPublished', lang)}</p>
          <p>{t('summary', 'readConfirmed', lang).replace('{min}', String(MIN_DESCRIPTION_LENGTH))}</p>
          <p>
            {t('summary', 'readStages', lang)}{' '}
            <Link href="/dashboard" className="text-blue-600 hover:underline">{t('summary', 'toDashboard', lang)}</Link>
          </p>
        </div>
      </details>
    </section>
  )
}

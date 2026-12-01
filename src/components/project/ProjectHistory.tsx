import { History } from 'lucide-react'
import { t, type Lang } from '@/lib/i18n'
import type { HistoryKind, HistoryLine } from '@/lib/project-history'
import { formatDate } from '@/lib/datetime'

const DOT: Record<HistoryKind, string> = {
  created: 'bg-slate-300',
  edited: 'bg-slate-300',
  passportSet: 'bg-slate-300',
  passportRemoved: 'bg-slate-300',
  fileAdded: 'bg-slate-300',
  stage: 'bg-blue-500',
  publication: 'bg-emerald-500',
}

function lineText(line: HistoryLine, lang: Lang): string {
  const label = t('history', line.kind, lang)
  if (line.kind === 'stage') return `${label}: ${t('status', line.from ?? '', lang)} → ${t('status', line.to ?? '', lang)}`
  if (line.kind === 'publication') return `${label}: ${t('history', `pub_${line.from}`, lang)} → ${t('history', `pub_${line.to}`, lang)}`
  return label
}

/**
 * История изменений карточки: что и когда менялось и кто — вуз или администратор.
 * Текст правок, имена и почта не показываются. Блок видят те же, кто видит
 * отметку подтверждения (lib/stage-path: canSeeConfirmation).
 */
export function ProjectHistory({ lines, lang }: { lines: (HistoryLine & { count: number })[]; lang: Lang }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h2 className="mb-4 flex items-center gap-2 font-semibold text-slate-700">
        <History size={16} className="text-slate-400" />
        {t('history', 'title', lang)}
      </h2>
      {lines.length === 0 ? (
        <p className="text-sm text-slate-400">{t('history', 'empty', lang)}</p>
      ) : (
        <ol className="space-y-3">
          {lines.map((line, index) => (
            <li key={index} className="flex items-start gap-3 text-sm">
              <span aria-hidden className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT[line.kind]}`} />
              <span className="min-w-0">
                <span className="text-slate-700">
                  {lineText(line, lang)}{line.count > 1 ? ` ×${line.count}` : ''}
                </span>
                <span className="block text-xs text-slate-400">
                  {formatDate(line.at)}{line.who ? ` · ${t('history', `by_${line.who}`, lang)}` : ''}
                </span>
              </span>
            </li>
          ))}
        </ol>
      )}
      <p className="mt-4 text-xs text-slate-400">{t('history', 'privateNote', lang)}</p>
    </div>
  )
}

import type { ProjectStatus } from '@prisma/client'
import { Check } from 'lucide-react'
import { t, type Lang } from '@/lib/i18n'
import { STAGES } from '@/lib/stage-path'
import { MIN_DESCRIPTION_LENGTH } from '@/lib/project-completeness'
import type { ChecklistItem } from '@/lib/card-checklist'
import type { StageMark } from '@/lib/project-history'
import { formatDate } from '@/lib/datetime'

interface Props {
  status: ProjectStatus
  lang: Lang
  /** null — зрителю не положено знать о подтверждении: в HTML ничего не уходит */
  confirmation: { confirmed: boolean; items: ChecklistItem[]; descriptionLength: number } | null
  /** Когда и кем проект переведён на стадию — только для переходов, записанных в журнале */
  marks?: Partial<Record<string, StageMark>>
}

/** Текст пункта чек-листа на языке интерфейса: тот же, что в «Следующем шаге» панели заполнения. */
export function checklistItemText(item: ChecklistItem, descriptionLength: number, lang: Lang): string {
  if (item.key === 'documents' && item.level === 'required') return t('stagePath', 'evidence', lang)
  if (item.key === 'shortDescription') return t('stagePath', 'shortDescription', lang).replace('{n}', String(descriptionLength))
  return t('stagePath', item.key, lang)
}

/** Дорожка стадий: горизонтальная от sm, вертикальная на телефоне. */
export function StagePath({ status, lang, confirmation, marks = {} }: Props) {
  const current = STAGES.indexOf(status)

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 mb-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="font-semibold text-slate-700">{t('stagePath', 'title', lang)}</h2>
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-slate-600">
            {t('stagePath', 'declared', lang)}: {t('status', status, lang)}
          </span>
          {confirmation && (
            <span className={`rounded-full border px-2.5 py-1 ${confirmation.confirmed
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-amber-200 bg-amber-50 text-amber-700'}`}>
              {t('stagePath', 'confirmed', lang)}: {t('stagePath', confirmation.confirmed ? 'yes' : 'no', lang)}
            </span>
          )}
        </div>
      </div>

      <ol aria-label={t('stagePath', 'stages', lang)} className="flex flex-col gap-2 sm:flex-row sm:gap-0">
        {STAGES.map((stage, i) => {
          const done = i < current
          const isCurrent = i === current
          // Дата — только у пройденных и текущей стадии: если проект вернули назад,
          // у стадий впереди старая отметка читалась бы как «уже достигнуто»
          const mark = i <= current ? marks[stage] : undefined
          return (
            <li key={stage} aria-current={isCurrent ? 'step' : undefined}
              className="relative flex items-center gap-3 sm:flex-1 sm:flex-col sm:gap-1.5 sm:text-center">
              {i > 0 && (
                <>
                  {/* Соединительные линии: вертикальная в зазоре до sm, горизонтальная от sm */}
                  <span aria-hidden className={`absolute left-[13px] -top-2 h-2 w-0.5 sm:hidden ${i <= current ? 'bg-blue-600' : 'bg-slate-200'}`} />
                  <span aria-hidden className={`absolute top-[13px] right-1/2 hidden h-0.5 w-full sm:block ${i <= current ? 'bg-blue-600' : 'bg-slate-200'}`} />
                </>
              )}
              {/* z-10: линия следующей стадии начинается от центра этого кружка и идёт в DOM позже */}
              <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-xs font-semibold ${
                done ? 'border-blue-600 bg-blue-600 text-white'
                  : isCurrent ? 'border-blue-600 bg-white text-blue-700 ring-4 ring-blue-500/20'
                  : 'border-slate-200 bg-white text-slate-400'}`}>
                {done ? <Check size={14} strokeWidth={3} /> : i + 1}
              </span>
              <span className={`text-sm ${isCurrent ? 'font-semibold text-blue-700' : done ? 'text-slate-700' : 'text-slate-400'}`}>
                {t('status', stage, lang)}
                {isCurrent && <span className="sr-only"> — {t('stagePath', 'current', lang)}</span>}
                {mark && (
                  <span className="block text-[11px] font-normal text-slate-400">
                    {formatDate(mark.at)}{mark.who ? ` · ${t('history', `by_${mark.who}`, lang)}` : ''}
                  </span>
                )}
              </span>
            </li>
          )
        })}
      </ol>

      {confirmation && (
        <div className="mt-5 border-t border-slate-100 pt-4">
          <p className="text-xs text-slate-500">
            {t('stagePath', 'rule', lang).replace('{min}', String(MIN_DESCRIPTION_LENGTH))}{' '}
            {t('stagePath', 'privateNote', lang)}
          </p>
          {confirmation.items.length > 0 && (
            <>
              <h3 className="mt-3 mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t('stagePath', 'missing', lang)}</h3>
              <ul className="space-y-1.5 text-sm text-slate-700">
                {confirmation.items.map(item => (
                  <li key={item.key} className="flex gap-2">
                    <span aria-hidden className={`mt-2 h-1.5 w-1.5 shrink-0 rounded-full ${item.level === 'required' ? 'bg-red-500' : 'bg-amber-400'}`} />
                    <span>
                      {checklistItemText(item, confirmation.descriptionLength, lang)}
                      {item.level === 'required' && <span className="ml-1 text-xs text-red-600">({t('stagePath', 'required', lang)})</span>}
                    </span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </section>
  )
}

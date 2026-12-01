'use client'

import { useState } from 'react'
import { Sparkles, Loader2, Check, X, AlertCircle, CircleAlert, HelpCircle } from 'lucide-react'
import { cardChecklist, type ChecklistInput, type ChecklistItem } from '@/lib/card-checklist'
import { useLang } from '@/context/LangContext'

type TextField = 'description' | 'impact' | 'results'

interface Suggestions {
  description: string
  impact: string
  results: string
  tags: string[]
  questions: string[]
}

interface Props {
  /** Текущие значения полей формы — читаются в момент нажатия */
  getValues: () => ChecklistInput & { title: string; tags: string[] }
  /** Записывает принятое предложение в поле формы (без сохранения карточки) */
  applyText: (field: TextField, value: string) => void
  applyTags: (tags: string[]) => void
}

/**
 * ИИ-помощник в форме карточки.
 *
 * Показывает, чего не хватает карточке, и предлагает текст полей. Ничего не
 * сохраняет сам: автор принимает или отклоняет каждое предложение, а потом
 * сохраняет карточку обычной кнопкой.
 */
export function AiAssistPanel({ getValues, applyText, applyTags }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [checklist, setChecklist] = useState<ChecklistItem[] | null>(null)
  const [suggestions, setSuggestions] = useState<Suggestions | null>(null)
  const [done, setDone] = useState<Record<string, 'accepted' | 'rejected'>>({})
  const [descriptionLength, setDescriptionLength] = useState(0)
  const { t } = useLang()

  // Подписи полей и пунктов чек-листа — из тех же ключей, что у панели заполнения и «Пути проекта»
  const fieldLabel: Record<TextField, string> = {
    description: t('importSection', 'cPdesc'),
    impact: t('project', 'impact'),
    results: t('project', 'results'),
  }
  const itemText = (item: ChecklistItem) =>
    item.key === 'documents' && item.level === 'required' ? t('stagePath', 'evidence')
      : item.key === 'shortDescription' ? t('stagePath', 'shortDescription').replace('{n}', String(descriptionLength))
      : t('stagePath', item.key)

  async function run() {
    const values = getValues()
    setError('')
    setDone({})
    setSuggestions(null)
    setChecklist(cardChecklist(values))
    setDescriptionLength((values.description ?? '').replace(/\s+/g, ' ').trim().length)

    if (values.title.trim().length < 3) {
      setError(t('aiAssist', 'needTitle'))
      return
    }

    setLoading(true)
    try {
      const res = await fetch('/api/projects/assist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: values.title,
          description: values.description,
          impact: values.impact,
          results: values.results,
          status: values.status,
          implementedAt: values.implementedAt,
          tags: values.tags,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || t('aiAssist', 'failed'))
      setSuggestions(data)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const mark = (key: string, state: 'accepted' | 'rejected') => setDone(prev => ({ ...prev, [key]: state }))

  const textFields = (['description', 'impact', 'results'] as TextField[]).filter(
    field => suggestions?.[field]?.trim(),
  )
  const hasTags = !!suggestions?.tags?.length
  const nothing = suggestions && textFields.length === 0 && !hasTags && !suggestions.questions.length

  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Sparkles size={16} className="text-violet-600" />
          <span className="text-sm font-semibold text-slate-800">{t('aiAssist', 'title')}</span>
        </div>
        <p className="min-w-0 flex-1 text-xs text-slate-500">
          {t('aiAssist', 'intro')}
        </p>
        <button
          type="button"
          onClick={run}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg bg-violet-600 px-3 py-1.5 text-sm font-medium text-white transition-colors hover:bg-violet-700 disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          {loading ? t('aiAssist', 'checking') : t('aiAssist', 'check')}
        </button>
      </div>

      {checklist && (
        <div className="mt-4">
          {checklist.length === 0 ? (
            <p className="flex items-center gap-1.5 text-sm text-emerald-700">
              <Check size={14} /> {t('aiAssist', 'complete')}
            </p>
          ) : (
            <ul className="space-y-1.5">
              {checklist.map(item => (
                <li key={item.key} className="flex items-start gap-2 text-sm">
                  {item.level === 'required'
                    ? <CircleAlert size={14} className="mt-0.5 shrink-0 text-red-500" />
                    : <AlertCircle size={14} className="mt-0.5 shrink-0 text-amber-500" />}
                  <span className={item.level === 'required' ? 'text-slate-800' : 'text-slate-600'}>{itemText(item)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      {suggestions && (
        <div className="mt-4 space-y-3">
          {textFields.map(field => (
            <div key={field} className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-violet-600">
                  {t('aiAssist', 'suggestion')} · {fieldLabel[field]}
                </span>
                {done[field] ? (
                  <span className="text-xs text-slate-400">
                    {done[field] === 'accepted' ? t('aiAssist', 'accepted') : t('aiAssist', 'rejected')}
                  </span>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { applyText(field, suggestions[field]); mark(field, 'accepted') }}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700">
                      <Check size={12} /> {t('aiAssist', 'accept')}
                    </button>
                    <button type="button" onClick={() => mark(field, 'rejected')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <X size={12} /> {t('aiAssist', 'reject')}
                    </button>
                  </div>
                )}
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">{suggestions[field]}</p>
            </div>
          ))}

          {hasTags && (
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-violet-600">{t('aiAssist', 'suggestion')} · {t('project', 'tags')}</span>
                {done.tags ? (
                  <span className="text-xs text-slate-400">{done.tags === 'accepted' ? t('aiAssist', 'added') : t('aiAssist', 'rejected')}</span>
                ) : (
                  <div className="flex gap-2">
                    <button type="button" onClick={() => { applyTags(suggestions.tags); mark('tags', 'accepted') }}
                      className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-emerald-700">
                      <Check size={12} /> {t('common', 'add')}
                    </button>
                    <button type="button" onClick={() => mark('tags', 'rejected')}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <X size={12} /> {t('aiAssist', 'reject')}
                    </button>
                  </div>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.tags.map(tag => (
                  <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">#{tag}</span>
                ))}
              </div>
            </div>
          )}

          {suggestions.questions.length > 0 && (
            <div className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <HelpCircle size={12} /> {t('aiAssist', 'questions')}
              </p>
              <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
                {suggestions.questions.map(question => <li key={question}>{question}</li>)}
              </ul>
            </div>
          )}

          {nothing && <p className="text-sm text-slate-600">{t('aiAssist', 'nothing')}</p>}

          <p className="text-xs text-slate-400">
            {t('aiAssist', 'disclaimer')}
          </p>
        </div>
      )}
    </div>
  )
}

'use client'

import { useState } from 'react'
import { Check, Copy } from 'lucide-react'

interface Props {
  text: string
  /** Подписи приходят с сервера уже на языке запроса */
  labels: { copy: string; copied: string; manual: string }
}

/** Кладёт текст сводки в буфер обмена; если браузер не даёт — показывает текст для ручного копирования. */
export function CopySummaryButton({ text, labels }: Props) {
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setState('copied')
      setTimeout(() => setState('idle'), 2500)
    } catch {
      setState('manual')
    }
  }

  return (
    <div className="text-right">
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:border-blue-300 hover:text-blue-600"
      >
        {state === 'copied' ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
        <span aria-live="polite">{state === 'copied' ? labels.copied : labels.copy}</span>
      </button>
      {state === 'manual' && (
        <textarea
          readOnly
          value={text}
          rows={4}
          onFocus={event => event.currentTarget.select()}
          className="mt-2 block w-full min-w-64 rounded-lg border border-slate-200 bg-white p-2 text-left text-xs text-slate-700"
          aria-label={labels.manual}
        />
      )}
    </div>
  )
}

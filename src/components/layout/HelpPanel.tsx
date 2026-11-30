'use client'

import Link from 'next/link'
import * as Dialog from '@radix-ui/react-dialog'
import { CircleHelp, Mail, X } from 'lucide-react'
import { useLang } from '@/context/LangContext'
import { HELP, helpSetFor } from '@/lib/help-content'

const TRIGGER_STYLES = {
  // Шапка портала: на синем фоне, как ссылка «Админ»
  header: 'flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-white/60 hover:text-white hover:bg-white/10 transition-all text-sm shrink-0',
  // Мобильное меню шапки: как пункты меню
  menu: 'flex w-full items-center gap-2.5 px-3 py-2.5 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-all text-sm',
  // Боковая панель админки: как кнопка «Выйти»
  sidebar: 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-500 transition-colors hover:bg-slate-50 hover:text-slate-700',
} as const

/**
 * Кнопка «Помощь» и панель с вопросами и ответами для роли. Тексты лежат в
 * бандле (src/lib/help-content.ts): ответ открывается без запроса к серверу.
 */
export function HelpPanel({ role, variant }: { role: string | null; variant: keyof typeof TRIGGER_STYLES }) {
  const { lang, t } = useLang()
  const set = helpSetFor(role)
  if (!set) return null

  return (
    <Dialog.Root>
      <Dialog.Trigger className={TRIGGER_STYLES[variant]}>
        <CircleHelp size={variant === 'menu' ? 15 : 14} className="shrink-0" />
        {t('help', 'button')}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
        <Dialog.Content className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white shadow-2xl focus:outline-none">
          <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <Dialog.Title className="font-semibold text-slate-800">{t('help', 'title')}</Dialog.Title>
            <Dialog.Close className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700" aria-label={t('common', 'close')}>
              <X size={18} />
            </Dialog.Close>
          </div>
          <Dialog.Description className="sr-only">{t('help', 'description')}</Dialog.Description>

          <div className="flex-1 space-y-2 overflow-y-auto p-5">
            {HELP[set].map(item => (
              <details key={item.id} className="group rounded-xl border border-slate-200 bg-white">
                <summary className="cursor-pointer list-none px-4 py-3 text-sm font-medium text-slate-800 marker:hidden">
                  {item.question[lang]}
                </summary>
                <div className="border-t border-slate-100 px-4 py-3">
                  <p className="text-sm leading-relaxed text-slate-600">{item.answer[lang]}</p>
                  <Dialog.Close asChild>
                    <Link href="/contacts" prefetch={false} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline">
                      <Mail size={14} /> {t('help', 'writeAdmin')}
                    </Link>
                  </Dialog.Close>
                </div>
              </details>
            ))}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

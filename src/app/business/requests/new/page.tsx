import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { UserRole } from '@prisma/client'
import { requireRole } from '@/lib/auth'
import { RequestForm } from '@/components/business/RequestForm'
import { t } from '@/lib/i18n'
import { getRequestLang } from '@/lib/i18n-server'

export default async function NewBusinessRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ description?: string }>
}) {
  const { description } = await searchParams
  // Запросы создаёт только бизнес; модераторы панель лишь просматривают
  await requireRole([UserRole.BUSINESS], '/business/requests/new')
  const lang = await getRequestLang()

  return (
    <div className="max-w-3xl">
      <Link href="/business/requests" className="mb-4 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft size={14} /> {t('partner', 'myTasks', lang)}
      </Link>
      <h1 className="mb-1 text-xl font-bold text-slate-800">{t('partner', 'newTask', lang)}</h1>
      <p className="mb-5 text-sm text-slate-500">
        {t('partner', 'newTaskIntro', lang)}
      </p>
      <RequestForm defaultDescription={(description ?? '').slice(0, 1500)} />
    </div>
  )
}

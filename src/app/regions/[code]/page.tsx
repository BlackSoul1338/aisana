export const dynamic = 'force-dynamic'

import { prisma } from '@/lib/prisma'
import { ProjectStatus } from '@prisma/client'
import { PUBLISHED_ONLY } from '@/lib/publication'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const lang = await getRequestLang()
  const { code } = await params
  // Коды регионов в БД хранятся в верхнем регистре, а ссылки с карты
  // ведут на /regions/ast — без toUpperCase() метаданные не находили регион
  // и во вкладке браузера мелькало «Регион не найден», хотя страница открывалась.
  const region = await prisma.region.findFirst({
    where: { code: code.toUpperCase() },
    select: { name: true, nameKz: true },
  })
  // Несуществующий код — сразу отдаём страницу «не найдено»,
  // чтобы во вкладке не появлялся заголовок «Регион не найден»
  if (!region) notFound()
  const title = lang === 'kz' && region.nameKz ? region.nameKz : region.name
  const description = `${t('region', 'metaDesc', lang)} ${title}: ${t('region', 'metaSuffix', lang)}`
  return {
    title,
    description,
    openGraph: { title, description },
  }
}
import { PageLayout } from '@/components/layout/PageLayout'
import Link from 'next/link'
import { ArrowLeft, Building2, FolderKanban, CheckCircle } from 'lucide-react'
import { ProjectCard } from '@/components/ui/project-card'
import { requireUser } from '@/lib/auth'
import { pluralUnit } from '@/lib/plural'
import { t } from '@/lib/i18n'
import { getRequestLang } from '@/lib/i18n-server'

export default async function RegionPage({ params }: { params: Promise<{ code: string }> }) {
  // Настоящая проверка сессии: middleware смотрит только наличие cookie
  await requireUser('/')
  const lang = await getRequestLang()
  const { code } = await params
  const region = await prisma.region.findFirst({
    where: { code: code.toUpperCase() },
    include: {
      universities: {
        include: {
          _count: { select: { projects: { where: PUBLISHED_ONLY } } },
          projects: {
            where: PUBLISHED_ONLY,
            include: { university: { include: { region: true } }, technologies: true },
            orderBy: { createdAt: 'desc' },
            take: 6,
          },
        },
      },
    },
  })

  if (!region) notFound()

  const totalProjects = region.universities.reduce((s, u) => s + u._count.projects, 0)
  // Считаем по всей базе, а не по срезу take:6 — иначе «Внедрено» занижено
  const implementedCount = await prisma.project.count({
    where: {
      ...PUBLISHED_ONLY,
      status: { in: [ProjectStatus.IMPLEMENTED, ProjectStatus.SCALED] },
      university: { region: { code: code.toUpperCase() } },
    },
  })
  const allRecentProjects = region.universities.flatMap(u => u.projects)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 6)

  return (
    <PageLayout>
      <Link href="/" className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-700 mb-6 transition-colors">
        <ArrowLeft size={14} /> {t('region', 'toMap', lang)}
      </Link>

      <div className="bg-gradient-to-r from-blue-600 to-blue-800 rounded-xl p-6 mb-6 text-white">
        <h1 className="text-3xl font-bold mb-1">{lang === 'kz' && region.nameKz ? region.nameKz : region.name}</h1>
        {region.nameKz && <p className="text-blue-200 text-sm mb-4">{lang === 'kz' ? region.name : region.nameKz}</p>}
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {[
            { icon: Building2, label: t('region', 'statUni', lang), value: region.universities.length },
            { icon: FolderKanban, label: t('region', 'statProjects', lang), value: totalProjects },
            { icon: CheckCircle, label: t('region', 'statImplemented', lang), value: implementedCount },
          ].map(stat => (
            <div key={stat.label} className="flex items-center gap-2">
              <stat.icon size={16} className="text-blue-300" />
              <span className="text-2xl font-bold">{stat.value}</span>
              <span className="text-blue-200 text-sm">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>

      <h2 className="text-lg font-semibold text-slate-800 mb-4">{t('region', 'universities', lang)} ({region.universities.length})</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {region.universities.map(uni => (
          <Link key={uni.id} href={`/universities/${uni.id}`}>
            <div className="bg-white border border-slate-200 rounded-xl p-5 hover:border-blue-300 hover:shadow-md transition-all">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-xs shrink-0">
                  {(uni.shortName || uni.name).slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0">
                  {uni.shortName && <p className="text-xs font-semibold text-blue-600">{uni.shortName}</p>}
                  <p className="text-sm font-medium text-slate-700 truncate">{lang === 'kz' && uni.nameKz ? uni.nameKz : uni.name}</p>
                </div>
              </div>
              <div className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
                <FolderKanban size={12} className="text-blue-400" />
                <span className="font-semibold text-slate-700">{uni._count.projects}</span> {pluralUnit(uni._count.projects, lang, 'unitProject')}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {allRecentProjects.length > 0 && (
        <>
          <h2 className="text-lg font-semibold text-slate-800 mb-4">{t('region', 'lastProjects', lang)}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {allRecentProjects.map(p => (
              <ProjectCard key={p.id} project={p as any} lang={lang} />
            ))}
          </div>
        </>
      )}
    </PageLayout>
  )
}

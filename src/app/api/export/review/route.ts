import { NextRequest, NextResponse } from 'next/server'
import { UserRole } from '@prisma/client'
import * as XLSX from 'xlsx'
import { requireApiRole } from '@/lib/auth'
import { audit } from '@/lib/audit'
import { t } from '@/lib/i18n'
import { getClientIp, rateLimit } from '@/lib/rate-limit'
import { loadReviewSignals } from '@/lib/review-data'

export const dynamic = 'force-dynamic'

/**
 * Списки панели «Проверка» одним файлом: по листу на сигнал. Доступ тот же,
 * что у самой панели, — только администратор.
 */
export async function GET(request: NextRequest) {
  try {
    const { user, response } = await requireApiRole(request, [UserRole.ADMIN])
    if (response) return response
    const lang = request.cookies.get('lang')?.value === 'kz' ? 'kz' : 'ru'

    const ip = getClientIp(request)
    if (!rateLimit(`export-review:${ip}`, 5, 60 * 1000).ok) {
      return NextResponse.json({ error: 'Слишком много запросов на экспорт' }, { status: 429 })
    }

    const signals = await loadReviewSignals()
    const origin = new URL(request.url).origin
    const header = (extra: string) => [
      t('review', 'colUniversity', lang), t('review', 'colProject', lang), t('review', 'colStage', lang),
      extra, t('review', 'colLink', lang),
    ]
    const row = (id: string, extra: string) => {
      const card = signals.cards[id]
      return [card.university, card.title, t('status', card.status, lang), extra, `${origin}/admin/projects/${id}/edit`]
    }

    const wb = XLSX.utils.book_new()
    const addSheet = (name: string, rows: string[][]) => {
      const ws = XLSX.utils.aoa_to_sheet(rows)
      ws['!cols'] = [36, 50, 18, 60, 60].map(wch => ({ wch }))
      // Имя листа в Excel — не длиннее 31 знака
      XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31))
    }

    addSheet(t('review', 'sharedTitle', lang), [
      header(t('review', 'colAddress', lang)),
      ...signals.sharedLinks.flatMap(link => link.projectIds.map(id => row(id, link.url))),
    ])
    addSheet(t('review', 'stageTitle', lang), [
      header(t('review', 'colNote', lang)),
      ...signals.stageText.map(id => row(id, t('review', 'noteStage', lang))),
    ])
    addSheet(t('review', 'duplicateTitle', lang), [
      header(t('review', 'colGroup', lang)),
      ...signals.duplicates.flatMap((group, index) => group.map(id => row(id, String(index + 1)))),
    ])
    addSheet(t('review', 'placeholderTitle', lang), [
      header(t('review', 'colNote', lang)),
      ...signals.placeholders.map(id => row(id, t('review', 'notePlaceholder', lang))),
    ])

    const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' })
    const date = new Date().toISOString().slice(0, 10)

    await audit(user, 'EXPORT', 'review', null, `lang=${lang}`,
      { ip, userAgent: request.headers.get('user-agent') })

    return new NextResponse(buffer, {
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="aisana_review_${date}.xlsx"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    console.error('Review export error:', error)
    return NextResponse.json({ error: 'Ошибка формирования файла' }, { status: 500 })
  }
}

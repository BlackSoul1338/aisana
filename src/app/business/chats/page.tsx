import { UserRole } from '@prisma/client'
import { requireRole } from '@/lib/auth'
import { ConversationList } from '@/components/business/Conversations'
import { t } from '@/lib/i18n'
import { getRequestLang } from '@/lib/i18n-server'

export const dynamic = 'force-dynamic'

export default async function ChatsPage() {
  const user = await requireRole([UserRole.BUSINESS, UserRole.ADMIN, UserRole.EDITOR], '/business/chats')
  const lang = await getRequestLang()

  return (
    <div>
      <h1 className="mb-1 text-xl font-bold text-slate-800">{t('partner', 'chats', lang)}</h1>
      <p className="mb-5 text-sm text-slate-500">{t('partner', 'chatsIntroPartner', lang)}</p>
      <ConversationList user={user} lang={lang} basePath="/business/chats" />
    </div>
  )
}

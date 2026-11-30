import { UserRole } from '@prisma/client'
import { requireRole } from '@/lib/auth'
import { ConversationView } from '@/components/business/Conversations'
import { getRequestLang } from '@/lib/i18n-server'

export const dynamic = 'force-dynamic'

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole([UserRole.BUSINESS, UserRole.ADMIN, UserRole.EDITOR], '/business/chats')
  const { id } = await params
  const lang = await getRequestLang()

  return <ConversationView user={user} id={id} lang={lang} basePath="/business/chats" />
}

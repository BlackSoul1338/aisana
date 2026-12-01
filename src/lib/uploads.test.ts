import { beforeEach, describe, expect, it, vi } from 'vitest'

// Права проверяются по привязкам файла в базе: подменяем только два запроса Prisma
const db = vi.hoisted(() => ({
  files: [] as { project: { universityId: string; publication: string } }[],
  passports: [] as { universityId: string; publication: string }[],
}))

vi.mock('@vercel/blob', () => ({ del: vi.fn() }))
vi.mock('@/lib/prisma', () => ({
  prisma: {
    projectFile: { findMany: vi.fn(async () => db.files) },
    project: { findMany: vi.fn(async () => db.passports) },
  },
}))

import { canAttachUpload } from './uploads'
import { prisma } from '@/lib/prisma'

const URL = '/uploads/passport-3f9c.pdf'
const repA = { role: 'UNIVERSITY_REP' as const, universityId: 'uni-a' }
const editor = { role: 'EDITOR' as const, universityId: null }

describe('canAttachUpload', () => {
  beforeEach(() => {
    db.files = []
    db.passports = []
    vi.clearAllMocks()
  })

  it('внешняя ссылка — без запросов к базе', async () => {
    expect(await canAttachUpload(repA, 'https://drive.google.com/file/d/1')).toBe(true)
    expect(prisma.projectFile.findMany).not.toHaveBeenCalled()
  })

  it('свежая загрузка без привязок разрешена', async () => {
    expect(await canAttachUpload(repA, URL)).toBe(true)
  })

  it('файл чужого черновика представитель другого вуза привязать не может', async () => {
    db.files = [{ project: { universityId: 'uni-b', publication: 'DRAFT' } }]
    expect(await canAttachUpload(repA, URL)).toBe(false)
  })

  it('паспорт чужого черновика — тоже отказ', async () => {
    db.passports = [{ universityId: 'uni-b', publication: 'REVIEW' }]
    expect(await canAttachUpload(repA, URL)).toBe(false)
  })

  it('файл опубликованной или своей карточки привязать можно', async () => {
    db.files = [{ project: { universityId: 'uni-b', publication: 'PUBLISHED' } }]
    expect(await canAttachUpload(repA, URL)).toBe(true)

    db.files = [{ project: { universityId: 'uni-a', publication: 'DRAFT' } }]
    expect(await canAttachUpload(repA, URL)).toBe(true)
  })

  it('модератор видит любые черновики', async () => {
    db.passports = [{ universityId: 'uni-b', publication: 'DRAFT' }]
    expect(await canAttachUpload(editor, URL)).toBe(true)
  })

  it('ищет привязки по имени файла в обоих местах', async () => {
    await canAttachUpload(repA, `https://portal.example${URL}`)
    expect(prisma.projectFile.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { url: { endsWith: URL } } }))
    expect(prisma.project.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: { agentPassportPdf: { endsWith: URL } } }))
  })
})

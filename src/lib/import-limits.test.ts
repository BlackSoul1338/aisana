import { describe, expect, it } from 'vitest'
import { checkImportRequestSize, checkImportRows, checkImportSize, MAX_IMPORT_BYTES, MAX_IMPORT_ROWS } from './import-limits'

describe('checkImportRequestSize', () => {
  it('без Content-Length или с нечисловым значением запрос не принимается', () => {
    // Иначе formData() прочитал бы в память тело любого размера
    expect(checkImportRequestSize(null)).not.toBeNull()
    expect(checkImportRequestSize('')).not.toBeNull()
    expect(checkImportRequestSize('abc')).not.toBeNull()
  })

  it('файл на пределе плюс поля формы проходит', () => {
    expect(checkImportRequestSize(String(MAX_IMPORT_BYTES))).toBeNull()
    expect(checkImportRequestSize(String(MAX_IMPORT_BYTES + 512 * 1024))).toBeNull()
  })

  it('тело заметно больше предела отклоняется', () => {
    expect(checkImportRequestSize(String(MAX_IMPORT_BYTES * 2))).toMatch(/МБ/)
  })
})

describe('checkImportSize и checkImportRows', () => {
  it('предел включительно', () => {
    expect(checkImportSize(MAX_IMPORT_BYTES)).toBeNull()
    expect(checkImportSize(MAX_IMPORT_BYTES + 1)).not.toBeNull()
    expect(checkImportRows(MAX_IMPORT_ROWS)).toBeNull()
    expect(checkImportRows(MAX_IMPORT_ROWS + 1)).not.toBeNull()
  })
})

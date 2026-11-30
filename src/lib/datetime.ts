/**
 * Форматирование дат и времени.
 *
 * Время в портале показывается по казахстанскому стандартному времени
 * (Asia/Qyzylorda, UTC+5). Сервер работает в UTC — без явной зоны браузер
 * показал бы время на 5 часов раньше местного.
 *
 * Зона задана константой, а не через TZ сервера: контейнер всё равно живёт
 * в UTC, а часовой пояс Казахстана не переводится на летнее время.
 */

/** Стандартный казахстанский часовой пояс (UTC+5, без перехода на летнее). */
export const TIME_ZONE = 'Asia/Qyzylorda'

/** Дата и время: «11.11.26, 15:00». */
export function formatDateTime(date: Date | string | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleString('ru-RU', {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Дата: «11.11.2026». */
export function formatDate(date: Date | string | null | undefined): string {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('ru-RU', {
    timeZone: TIME_ZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

// Казахские месяцы — свои: в части браузеров у Intl нет данных kk, и вместо
// «қараша» выходит «M11». Формы — как у Intl на сервере (CLDR).
const KZ_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан']
const KZ_MONTHS_SHORT = ['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.']

/** Части даты по казахстанскому времени: год, месяц (1–12), день, часы, минуты. */
function kzParts(date: Date | string) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIME_ZONE, year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(date))
  const get = (type: string) => parts.find(part => part.type === type)?.value ?? ''
  return { year: get('year'), month: Number(get('month')), day: Number(get('day')), hour: get('hour'), minute: get('minute') }
}

/** Дата словами: «11 ноября 2026 г.» / kz — «2026 ж. 11 қараша». */
export function formatDateLong(date: Date | string | null | undefined, lang: 'ru' | 'kz' = 'ru'): string {
  if (!date) return '—'
  if (lang === 'kz') {
    const { year, month, day } = kzParts(date)
    return `${year} ж. ${day} ${KZ_MONTHS[month - 1]}`
  }
  return new Date(date).toLocaleDateString('ru-RU', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

/** Время сообщения в диалоге: «25 нояб., 12:34» / kz — «25 қар., 12:34». */
export function formatMessageTime(date: Date | string, lang: 'ru' | 'kz' = 'ru'): string {
  if (lang === 'kz') {
    const { month, day, hour, minute } = kzParts(date)
    return `${day} ${KZ_MONTHS_SHORT[month - 1]}, ${hour}:${minute}`
  }
  return new Date(date).toLocaleString('ru-RU', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Дата в формате поля <input type="date">: «2026-11-11».
 *
 * Через toISOString() нельзя: это время UTC, и дата, сохранённая как
 * полночь по казахстанскому времени, уезжала на день назад.
 */
export function formatDateInput(date: Date | string | null | undefined): string {
  const value = date ? new Date(date) : new Date()
  if (Number.isNaN(value.getTime())) return ''
  return value.toLocaleDateString('en-CA', { timeZone: TIME_ZONE })
}

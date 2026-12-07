import { GENRES, READING_STATUSES } from '../types'
import type { AppData, Book, Genre, Quote, ReadingStatus, Settings } from '../types'
import { isDateString, todayString } from './date'
import { validGoal } from './stats'

// 백업 파일 만들기와 검사 (PRD US-12, 6.4 백업 파일 형식)

/** 백업 파일 = AppData + 내보낸 시각 (PRD 6.4) */
export interface BackupFile extends AppData {
  exportedAt: string
}

/** 가져올 수 있는 파일 크기 상한 (책 수천 권도 1~2MB 정도라 넉넉하다) */
export const BACKUP_MAX_BYTES = 10 * 1024 * 1024

/** 내려받을 파일 이름: reading-log-backup-YYYY-MM-DD.json (오늘 날짜, 한국 시간 기준) */
export function backupFileName(): string {
  return `reading-log-backup-${todayString()}.json`
}

/** 지금 데이터로 백업 파일 내용을 만든다. 마지막 백업 시각도 이 시각으로 적는다 */
export function createBackup(data: AppData, exportedAt: string): BackupFile {
  return {
    schemaVersion: 1,
    exportedAt,
    books: data.books,
    quotes: data.quotes,
    settings: { ...data.settings, lastBackupAt: exportedAt },
  }
}

/** 파일을 내 컴퓨터에 내려받게 한다 */
export function downloadJson(fileName: string, content: unknown): void {
  const blob = new Blob([JSON.stringify(content, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.append(link)
  link.click()
  link.remove()
  // 브라우저가 내려받기를 시작할 시간을 준 뒤 정리한다
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** ISO 시각을 내 컴퓨터 시간대의 YYYY-MM-DD로. 읽을 수 없으면 null */
export function toLocalDate(iso: string | undefined): string | null {
  if (!iso) return null
  const time = new Date(iso)
  if (Number.isNaN(time.getTime())) return null
  const month = String(time.getMonth() + 1).padStart(2, '0')
  const day = String(time.getDate()).padStart(2, '0')
  return `${time.getFullYear()}-${month}-${day}`
}

// ---------- 가져온 파일 검사 ----------
// 파일 안의 값을 하나씩 확인해서, 앱이 아는 칸만 골라 새로 만든다.
// 하나라도 틀리면 InvalidBackup을 던지고, 기존 데이터는 건드리지 않는다.

class InvalidBackup extends Error {}

function fail(): never {
  throw new InvalidBackup()
}

type Fields = Record<string, unknown>

function isObject(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function object(value: unknown): Fields {
  return isObject(value) ? value : fail()
}

function text(value: unknown): string {
  return typeof value === 'string' ? value : fail()
}

/** 비어 있지 않은 글자 (제목·문장처럼 꼭 있어야 하는 칸) */
function requiredText(value: unknown): string {
  const result = text(value)
  return result.trim() !== '' ? result : fail()
}

/** 없어도 되는 글자 칸. 없으면 undefined */
function optionalText(value: unknown): string | undefined {
  return value === undefined ? undefined : text(value)
}

/** 시각(ISO 문자열) */
function time(value: unknown): string {
  const result = text(value)
  return Number.isNaN(Date.parse(result)) ? fail() : result
}

/** 없어도 되는 날짜(YYYY-MM-DD). 빈 글자도 '없음'으로 본다 */
function optionalDate(value: unknown): string | undefined {
  if (value === undefined || value === '') return undefined
  const result = text(value)
  return isDateString(result) ? result : fail()
}

/** 없어도 되는 정수 (min 이상, max 이하) */
function optionalInteger(value: unknown, min: number, max = Infinity): number | undefined {
  if (value === undefined) return undefined
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max
    ? value
    : fail()
}

function textList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(text) : fail()
}

function oneOf<T extends string>(value: unknown, options: readonly T[]): T {
  return options.includes(value as T) ? (value as T) : fail()
}

/**
 * 표지 주소: 인터넷 주소(http/https)나 그림 데이터(data:image/)만 남긴다.
 * 그 밖의 주소는 파일 전체를 거부하지 않고 표지만 뺀다 (그 책은 기본 표지로 보인다).
 */
function optionalCoverUrl(value: unknown): string | undefined {
  const result = optionalText(value)
  if (result === undefined) return undefined
  return /^(https?:\/\/|data:image\/)/i.test(result) ? result : undefined
}

function toBook(value: unknown): Book {
  const raw = object(value)
  return {
    id: requiredText(raw.id),
    title: requiredText(raw.title),
    authors: textList(raw.authors),
    publisher: optionalText(raw.publisher),
    coverUrl: optionalCoverUrl(raw.coverUrl),
    isbn: optionalText(raw.isbn),
    pageCount: optionalInteger(raw.pageCount, 1),
    source: oneOf(raw.source, ['google', 'manual'] as const),
    googleBooksId: optionalText(raw.googleBooksId),
    status: oneOf<ReadingStatus>(raw.status, READING_STATUSES),
    rating: optionalInteger(raw.rating, 1, 5),
    review: optionalText(raw.review),
    genre: raw.genre === undefined ? undefined : oneOf<Genre>(raw.genre, GENRES),
    tags: textList(raw.tags),
    startedAt: optionalDate(raw.startedAt),
    finishedAt: optionalDate(raw.finishedAt),
    createdAt: time(raw.createdAt),
    updatedAt: time(raw.updatedAt),
  }
}

function toQuote(value: unknown, bookIds: Set<string>): Quote {
  const raw = object(value)
  const bookId = requiredText(raw.bookId)
  // 없는 책을 가리키는 문장은 받지 않는다 (PRD 6.2)
  if (!bookIds.has(bookId)) fail()
  return {
    id: requiredText(raw.id),
    bookId,
    text: requiredText(raw.text),
    page: optionalInteger(raw.page, 1),
    memo: optionalText(raw.memo),
    createdAt: time(raw.createdAt),
    updatedAt: time(raw.updatedAt),
  }
}

function toSettings(value: unknown, exportedAt: string): Settings {
  const raw = object(value)
  const yearlyGoals: Record<string, number> = {}
  for (const [year, goal] of Object.entries(object(raw.yearlyGoals))) {
    // 연도는 4자리, 목표는 1~999권 (설정 화면과 같은 규칙)
    if (!/^\d{4}$/.test(year)) fail()
    yearlyGoals[year] = validGoal(goal) ?? fail()
  }
  // 복원한 데이터는 이 백업 파일을 만든 때의 기록이므로, 마지막 백업은 그 시각으로 둔다
  return { yearlyGoals, lastBackupAt: exportedAt }
}

/** 같은 id가 두 번 나오면 안 된다 (책을 고르거나 지울 때 엉뚱한 것이 바뀐다) */
function assertUniqueIds(items: { id: string }[]): void {
  if (new Set(items.map((item) => item.id)).size !== items.length) fail()
}

/** 검사를 통과한 백업 파일 */
export type ParseBackupResult =
  { ok: true; data: AppData; exportedAt: string } | { ok: false; error: string }

export const BACKUP_FORMAT_ERROR =
  '백업 파일 형식이 아니에요. 이 앱에서 내보낸 파일인지 확인해 주세요. 기존 기록은 그대로예요.'

/** 파일 내용(글자)을 읽어 백업 파일이 맞는지 검사한다 */
export function parseBackup(content: string): ParseBackupResult {
  try {
    const raw = object(JSON.parse(content))
    if (raw.schemaVersion !== 1) fail()
    const exportedAt = time(raw.exportedAt)
    if (!Array.isArray(raw.books) || !Array.isArray(raw.quotes)) fail()
    const books = raw.books.map(toBook)
    assertUniqueIds(books)
    const bookIds = new Set(books.map((book) => book.id))
    const quotes = raw.quotes.map((quote) => toQuote(quote, bookIds))
    assertUniqueIds(quotes)
    const settings = toSettings(raw.settings, exportedAt)
    return { ok: true, exportedAt, data: { schemaVersion: 1, books, quotes, settings } }
  } catch (error) {
    // JSON이 아닌 파일(SyntaxError)과 형식이 틀린 파일(InvalidBackup)은 같은 안내를 한다
    if (error instanceof SyntaxError || error instanceof InvalidBackup) {
      return { ok: false, error: BACKUP_FORMAT_ERROR }
    }
    throw error
  }
}

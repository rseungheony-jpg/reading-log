import { getSupabase } from '../api/supabase'
import type { AppData, Book, Genre, Quote, ReadingStatus, Settings } from '../types'

// Supabase DB에서 기록을 읽고 쓰는 부분 (PRD US-15, 6.6)
// DB 칸 이름은 finished_at처럼 밑줄, 앱에서는 finishedAt처럼 쓴다. 여기서 서로 바꾼다.
// 비어 있는 값은 DB에서는 null, 앱에서는 undefined(칸 없음)로 쓴다.

/** 응답이 이 시간(밀리초) 안에 오지 않으면 실패로 본다 (인터넷이 멈춘 채 계속 기다리지 않게) */
const TIMEOUT_MS = 20_000

/** 한 번에 받아 오는 줄 수. Supabase는 기본으로 한 번에 1000줄까지만 돌려준다 */
const PAGE_SIZE = 1000

// ---------------------------------------------------------------------
// DB 줄 모양
// ---------------------------------------------------------------------

interface BookRow {
  id: string
  title: string
  authors: string[]
  publisher: string | null
  cover_url: string | null
  isbn: string | null
  page_count: number | null
  source: Book['source']
  google_books_id: string | null
  status: ReadingStatus
  rating: number | null
  review: string | null
  genre: Genre | null
  tags: string[]
  started_at: string | null
  finished_at: string | null
  created_at: string
  updated_at: string
}

interface QuoteRow {
  id: string
  book_id: string
  text: string
  page: number | null
  memo: string | null
  created_at: string
  updated_at: string
}

interface SettingsRow {
  yearly_goals: Record<string, number>
  last_backup_at: string | null
}

const BOOK_SELECT =
  'id,title,authors,publisher,cover_url,isbn,page_count,source,google_books_id,status,rating,review,genre,tags,started_at,finished_at,created_at,updated_at'
const QUOTE_SELECT = 'id,book_id,text,page,memo,created_at,updated_at'

/** 앱 칸 이름 → DB 칸 이름 (id·user_id는 따로 다룬다) */
const BOOK_COLUMNS: Record<keyof Omit<Book, 'id'>, string> = {
  title: 'title',
  authors: 'authors',
  publisher: 'publisher',
  coverUrl: 'cover_url',
  isbn: 'isbn',
  pageCount: 'page_count',
  source: 'source',
  googleBooksId: 'google_books_id',
  status: 'status',
  rating: 'rating',
  review: 'review',
  genre: 'genre',
  tags: 'tags',
  startedAt: 'started_at',
  finishedAt: 'finished_at',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
}

const QUOTE_COLUMNS: Record<keyof Omit<Quote, 'id'>, string> = {
  bookId: 'book_id',
  text: 'text',
  page: 'page',
  memo: 'memo',
  createdAt: 'created_at',
  updatedAt: 'updated_at',
}

// ---------------------------------------------------------------------
// 모양 바꾸기
// ---------------------------------------------------------------------

/** null → undefined (앱에서는 빈 칸을 아예 두지 않는다) */
function optional<T>(value: T | null): T | undefined {
  return value ?? undefined
}

/** DB 시각('…+00:00', 마이크로초까지)을 앱 형식('…Z', 밀리초까지)으로 맞춘다 */
function toIso(value: string): string {
  const time = new Date(value)
  return Number.isNaN(time.getTime()) ? value : time.toISOString()
}

/** undefined인 칸은 빼고 돌려준다 (예전처럼 "빈 칸은 아예 없음"을 지키려고) */
function withoutEmpty<T extends object>(value: T): T {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as T
}

function bookFromRow(row: BookRow): Book {
  return withoutEmpty<Book>({
    id: row.id,
    title: row.title,
    authors: row.authors ?? [],
    publisher: optional(row.publisher),
    coverUrl: optional(row.cover_url),
    isbn: optional(row.isbn),
    pageCount: optional(row.page_count),
    source: row.source,
    googleBooksId: optional(row.google_books_id),
    status: row.status,
    rating: optional(row.rating),
    review: optional(row.review),
    genre: optional(row.genre),
    tags: row.tags ?? [],
    startedAt: optional(row.started_at),
    finishedAt: optional(row.finished_at),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  })
}

function quoteFromRow(row: QuoteRow): Quote {
  return withoutEmpty<Quote>({
    id: row.id,
    bookId: row.book_id,
    text: row.text,
    page: optional(row.page),
    memo: optional(row.memo),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  })
}

/**
 * 앱의 (일부) 값을 DB 줄로 바꾼다.
 * 넘어온 칸만 바꾸고, 값이 undefined인 칸은 null로 보내서 DB에서도 비운다 (예: 별점 지우기).
 */
function toRow<T extends object>(
  values: Partial<T>,
  columns: Partial<Record<keyof T, string>>,
): Record<string, unknown> {
  const row: Record<string, unknown> = {}
  for (const key of Object.keys(values) as (keyof T)[]) {
    const column = columns[key]
    if (column) row[column] = values[key] ?? null
  }
  return row
}

// ---------------------------------------------------------------------
// 읽기
// ---------------------------------------------------------------------

/** Supabase가 돌려준 결과에 오류가 있으면 던진다 */
function check<T>(result: { data: T; error: unknown }): T {
  if (result.error) throw result.error
  return result.data
}

/** 표 하나의 내 줄을 전부 읽는다 (1000줄이 넘어도 나눠서 끝까지) */
async function selectAll<Row>(table: 'books' | 'quotes', columns: string): Promise<Row[]> {
  const rows: Row[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const page = check(
      await getSupabase()
        .from(table)
        .select(columns)
        .order('created_at')
        .order('id')
        .range(from, from + PAGE_SIZE - 1)
        .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
    ) as unknown as Row[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

/** 로그인한 계정의 기록 전체를 DB에서 읽는다. 실패하면 오류를 던진다 */
export async function fetchAppData(): Promise<AppData> {
  const [bookRows, quoteRows, settingsRow] = await Promise.all([
    selectAll<BookRow>('books', BOOK_SELECT),
    selectAll<QuoteRow>('quotes', QUOTE_SELECT),
    getSupabase()
      .from('settings')
      .select('yearly_goals,last_backup_at')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS))
      .maybeSingle()
      .then((result) => check(result) as SettingsRow | null),
  ])

  const settings: Settings = { yearlyGoals: settingsRow?.yearly_goals ?? {} }
  if (settingsRow?.last_backup_at) settings.lastBackupAt = toIso(settingsRow.last_backup_at)

  return {
    schemaVersion: 1,
    books: bookRows.map(bookFromRow),
    quotes: quoteRows.map(quoteFromRow),
    settings,
  }
}

// ---------------------------------------------------------------------
// 쓰기 — 모두 실패하면 오류를 던진다
// ---------------------------------------------------------------------

/** 고칠 줄이 없을 때 (다른 기기에서 이미 지운 경우 등) */
export class MissingRowError extends Error {}

/** 고친 줄이 하나도 없으면 실패로 본다 (저장된 것처럼 보이면 안 되므로) */
function expectUpdated(result: { data: unknown[] | null; error: unknown }) {
  const rows = check(result)
  if (!rows || rows.length === 0) throw new MissingRowError('고칠 기록을 찾지 못했어요.')
}

export async function insertBook(userId: string, book: Book): Promise<void> {
  check(
    await getSupabase()
      .from('books')
      .insert({ id: book.id, user_id: userId, ...toRow<Book>(book, BOOK_COLUMNS) })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

export async function updateBookRow(id: string, changes: Partial<Book>): Promise<void> {
  expectUpdated(
    await getSupabase()
      .from('books')
      .update(toRow<Book>(changes, BOOK_COLUMNS))
      .eq('id', id)
      .select('id')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

/** 책을 지우면 DB가 그 책의 문장도 함께 지운다 (schema.sql의 on delete cascade) */
export async function deleteBookRow(id: string): Promise<void> {
  // 이미 지워져 있어도 "지운 상태"라는 결과는 같으므로 실패로 보지 않는다
  check(
    await getSupabase()
      .from('books')
      .delete()
      .eq('id', id)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

export async function insertQuote(userId: string, quote: Quote): Promise<void> {
  check(
    await getSupabase()
      .from('quotes')
      .insert({ id: quote.id, user_id: userId, ...toRow<Quote>(quote, QUOTE_COLUMNS) })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

export async function updateQuoteRow(id: string, changes: Partial<Quote>): Promise<void> {
  expectUpdated(
    await getSupabase()
      .from('quotes')
      .update(toRow<Quote>(changes, QUOTE_COLUMNS))
      .eq('id', id)
      .select('id')
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

export async function deleteQuoteRow(id: string): Promise<void> {
  check(
    await getSupabase()
      .from('quotes')
      .delete()
      .eq('id', id)
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

/** 설정은 계정마다 1줄. 없으면 만들고, 있으면 넘어온 칸만 바꾼다 */
export async function saveSettingsRow(userId: string, changes: Partial<Settings>): Promise<void> {
  const row: Record<string, unknown> = { user_id: userId, updated_at: new Date().toISOString() }
  if ('yearlyGoals' in changes) row.yearly_goals = changes.yearlyGoals ?? {}
  if ('lastBackupAt' in changes) row.last_backup_at = changes.lastBackupAt ?? null
  check(
    await getSupabase()
      .from('settings')
      .upsert(row, { onConflict: 'user_id' })
      .abortSignal(AbortSignal.timeout(TIMEOUT_MS)),
  )
}

// ---------------------------------------------------------------------
// 통째로 바꾸기 (PRD US-16) — supabase/replace_data.sql의 replace_my_data
// ---------------------------------------------------------------------

/** 계정이 비어 있지 않아서 브라우저 기록을 올리지 않았을 때 */
export class AccountNotEmptyError extends Error {}

/** 기록이 많을 수 있어서 보통 저장보다 오래 기다린다 */
const REPLACE_TIMEOUT_MS = 60_000

/**
 * 내 계정의 기록 전체를 data로 바꾼다. 한 번에 처리돼서, 실패하면 아무것도 바뀌지 않는다.
 * onlyIfEmpty면 계정이 비어 있을 때만 바꾼다 (아니면 AccountNotEmptyError).
 * 실제로 들어간 책·문장 수를 돌려준다.
 */
export async function replaceMyData(
  data: AppData,
  onlyIfEmpty: boolean,
): Promise<{ books: number; quotes: number }> {
  const { data: counts, error } = await getSupabase()
    .rpc('replace_my_data', {
      new_books: data.books.map((book) => ({ id: book.id, ...toRow<Book>(book, BOOK_COLUMNS) })),
      new_quotes: data.quotes.map((quote) => ({
        id: quote.id,
        ...toRow<Quote>(quote, QUOTE_COLUMNS),
      })),
      new_settings: {
        yearly_goals: data.settings.yearlyGoals,
        last_backup_at: data.settings.lastBackupAt ?? null,
      },
      only_if_empty: onlyIfEmpty,
    })
    .abortSignal(AbortSignal.timeout(REPLACE_TIMEOUT_MS))
  if (error) {
    if (error.message === 'account_not_empty') throw new AccountNotEmptyError(error.message)
    throw error
  }
  const result = counts as { books: number; quotes: number }
  return { books: Number(result.books), quotes: Number(result.quotes) }
}

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppData, Book, NewBook, NewQuote, Quote, Settings } from '../types'
import { createEmptyData } from './storage'
import { useAuth } from './authContext'
import { withNewIds } from '../utils/backup'
import {
  AccountNotEmptyError,
  deleteBookRow,
  deleteQuoteRow,
  fetchAppData,
  insertBook,
  insertQuote,
  replaceMyData,
  saveSettingsRow,
  updateBookRow,
  updateQuoteRow,
} from './database'
import { DataContext } from './dataContext'
import type { DataContextValue, LoadStatus, ReplaceResult } from './dataContext'

function now(): string {
  return new Date().toISOString()
}

/** 화면에는 반영했지만 아직 DB 저장이 끝나지 않은 변경 하나 */
interface PendingChange {
  apply: (prev: AppData) => AppData
}

// 앱 전체를 감싸서, 로그인한 계정의 기록을 DB(Supabase)에서 불러와 나눠 주고
// 바뀔 때마다 DB에 저장한다 (PRD US-15).
//
// 화면에 보이는 내용 = "DB에 저장된 것으로 확인된 내용" + "저장 중인 변경들".
// 저장에 실패한 변경은 목록에서 빠지므로, 화면은 자연스럽게 실제 저장된 모습으로 돌아간다.
function DataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.id ?? null

  const [data, setData] = useState<AppData>(createEmptyData)
  const [loadStatus, setLoadStatus] = useState<LoadStatus>('idle')
  const [saveFailed, setSaveFailed] = useState(false)
  const [saving, setSaving] = useState(false)

  /** DB에 저장된 것으로 확인된 내용 */
  const saved = useRef<AppData>(createEmptyData())
  /** 저장 중인 변경들 (누른 순서대로) */
  const pending = useRef<PendingChange[]>([])
  /** DB 작업 줄: 앞의 작업이 끝나야 다음 작업을 한다 (누른 순서대로 저장되게) */
  const queue = useRef<Promise<void>>(Promise.resolve())
  /** 계정이 바뀔 때마다 1씩 늘어난다. 예전 계정의 늦게 온 결과는 버린다 */
  const session = useRef(0)
  /** 지금 기록의 주인 계정 */
  const owner = useRef<string | null>(null)

  /** 저장된 내용 위에 저장 중인 변경을 차례로 얹어서 화면에 보여 준다 */
  const show = useCallback(() => {
    setData(pending.current.reduce((prev, change) => change.apply(prev), saved.current))
    setSaving(pending.current.length > 0)
  }, [])

  const enqueue = useCallback((task: () => Promise<void>) => {
    queue.current = queue.current.then(task)
  }, [])

  // 로그인·로그아웃·계정 바꾸기 때마다 화면의 기록을 바로 비운다
  // (다른 계정의 기록이 잠깐이라도 보이지 않게, 그리는 도중에 바로 처리한다)
  const [shownOwner, setShownOwner] = useState<string | null>(null)
  if (shownOwner !== userId) {
    setShownOwner(userId)
    setData(createEmptyData())
    setSaveFailed(false)
    setSaving(false)
    setLoadStatus(userId ? 'loading' : 'idle')
  }

  /** DB에서 내 기록을 불러온다. 저장 중인 변경이 있으면 그게 끝난 뒤에 불러온다 */
  const startLoad = useCallback(() => {
    const current = session.current
    enqueue(async () => {
      if (current !== session.current) return
      try {
        const loaded = await fetchAppData()
        if (current !== session.current) return
        saved.current = loaded
        setLoadStatus('ok')
        show()
      } catch {
        if (current !== session.current) return
        setLoadStatus('error')
      }
    })
  }, [enqueue, show])

  const load = useCallback(() => {
    setLoadStatus('loading')
    startLoad()
  }, [startLoad])

  // 계정이 바뀌면 이전 계정의 저장 대기 작업을 버리고, 새 계정의 기록을 불러온다
  useEffect(() => {
    session.current += 1
    owner.current = userId
    pending.current = []
    queue.current = Promise.resolve()
    saved.current = createEmptyData()
    if (userId) startLoad()
  }, [userId, startLoad])

  // 저장이 끝나기 전에 탭을 닫거나 새로고침하려 하면 브라우저가 한 번 물어보게 한다
  useEffect(() => {
    if (!saving) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [saving])

  /**
   * 데이터를 바꾸는 모든 기능이 거치는 곳.
   * 화면에 바로 반영(apply)하고, 작업 줄에 DB 저장(persist)을 올린다.
   */
  const change = useCallback(
    (apply: PendingChange['apply'], persist: (userId: string) => Promise<void>) => {
      const current = session.current
      const userIdNow = owner.current
      if (!userIdNow) return
      const entry: PendingChange = { apply }
      pending.current = [...pending.current, entry]
      show()
      enqueue(async () => {
        if (current !== session.current) return
        let ok = true
        try {
          await persist(userIdNow)
        } catch {
          ok = false
        }
        if (current !== session.current) return
        pending.current = pending.current.filter((item) => item !== entry)
        if (ok) saved.current = apply(saved.current)
        else setSaveFailed(true)
        show()
      })
    },
    [enqueue, show],
  )

  const reload = useCallback(() => {
    setSaveFailed(false)
    load()
  }, [load])

  const dismissSaveError = useCallback(() => setSaveFailed(false), [])

  const addBook = useCallback(
    (input: NewBook): Book => {
      const time = now()
      const book: Book = { ...input, id: crypto.randomUUID(), createdAt: time, updatedAt: time }
      change(
        (prev) => ({ ...prev, books: [...prev.books, book] }),
        (owner) => insertBook(owner, book),
      )
      return book
    },
    [change],
  )

  const updateBook = useCallback(
    (id: string, changes: Partial<NewBook>) => {
      const full: Partial<Book> = { ...changes, updatedAt: now() }
      change(
        (prev) => ({
          ...prev,
          books: prev.books.map((book) => (book.id === id ? { ...book, ...full } : book)),
        }),
        () => updateBookRow(id, full),
      )
    },
    [change],
  )

  const deleteBook = useCallback(
    (id: string) => {
      change(
        (prev) => ({
          ...prev,
          books: prev.books.filter((book) => book.id !== id),
          quotes: prev.quotes.filter((quote) => quote.bookId !== id),
        }),
        () => deleteBookRow(id),
      )
    },
    [change],
  )

  const addQuote = useCallback(
    (input: NewQuote): Quote => {
      const time = now()
      const quote: Quote = { ...input, id: crypto.randomUUID(), createdAt: time, updatedAt: time }
      change(
        (prev) => ({ ...prev, quotes: [...prev.quotes, quote] }),
        (owner) => insertQuote(owner, quote),
      )
      return quote
    },
    [change],
  )

  const updateQuote = useCallback(
    (id: string, changes: Partial<Omit<NewQuote, 'bookId'>>) => {
      const full: Partial<Quote> = { ...changes, updatedAt: now() }
      change(
        (prev) => ({
          ...prev,
          quotes: prev.quotes.map((quote) => (quote.id === id ? { ...quote, ...full } : quote)),
        }),
        () => updateQuoteRow(id, full),
      )
    },
    [change],
  )

  const deleteQuote = useCallback(
    (id: string) => {
      change(
        (prev) => ({ ...prev, quotes: prev.quotes.filter((quote) => quote.id !== id) }),
        () => deleteQuoteRow(id),
      )
    },
    [change],
  )

  const updateSettings = useCallback(
    (changes: Partial<Settings>) => {
      change(
        (prev) => ({ ...prev, settings: { ...prev.settings, ...changes } }),
        (owner) => saveSettingsRow(owner, changes),
      )
    },
    [change],
  )

  const replaceAll = useCallback(
    (next: AppData, onlyIfEmpty: boolean) =>
      new Promise<ReplaceResult>((resolve) => {
        const current = session.current
        // 앞에 줄 선 저장이 모두 끝난 뒤에 바꾼다.
        // 바꾸는 동안은 "저장 중"으로 보여서 창 닫기 경고·로그아웃 잠금이 걸린다.
        const marker: PendingChange = { apply: (prev) => prev }
        pending.current = [...pending.current, marker]
        show()
        enqueue(async () => {
          let result: ReplaceResult = { status: 'failed' }
          let replaced: AppData | null = null
          if (current === session.current) {
            try {
              const data = withNewIds(next)
              const counts = await replaceMyData(data, onlyIfEmpty)
              replaced = data
              result = { status: 'ok', ...counts }
            } catch (error) {
              if (error instanceof AccountNotEmptyError) result = { status: 'notEmpty' }
              // 실패해도(시간 초과 등) 서버에서는 바뀌었을 수 있다.
              // 화면을 실제 계정 기록에 맞추려고, 화면을 가리지 않은 채 다시 불러온다.
              try {
                const loaded = await fetchAppData()
                if (current === session.current) replaced = loaded
              } catch {
                // 다시 불러오기도 실패하면 지금 화면을 그대로 둔다
              }
            }
          }
          if (current === session.current) {
            pending.current = pending.current.filter((item) => item !== marker)
            if (replaced) saved.current = replaced
            // 계정 기록 전체를 새로 맞췄으므로, 예전 저장 실패 안내는 지운다
            if (result.status === 'ok') setSaveFailed(false)
            show()
          }
          resolve(result)
        })
      }),
    [enqueue, show],
  )

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loadStatus,
      saveFailed,
      saving,
      reload,
      dismissSaveError,
      addBook,
      updateBook,
      deleteBook,
      addQuote,
      updateQuote,
      deleteQuote,
      updateSettings,
      replaceAll,
    }),
    [
      data,
      loadStatus,
      saveFailed,
      saving,
      reload,
      dismissSaveError,
      addBook,
      updateBook,
      deleteBook,
      addQuote,
      updateQuote,
      deleteQuote,
      updateSettings,
      replaceAll,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider

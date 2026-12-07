import { useCallback, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { AppData, Book, NewBook, NewQuote, Quote, Settings } from '../types'
import { createEmptyData, loadData, saveData } from './storage'
import { DataContext } from './dataContext'
import type { DataContextValue } from './dataContext'

function now(): string {
  return new Date().toISOString()
}

// 앱 전체를 감싸서 데이터를 나눠 주고, 바뀔 때마다 전체를 저장한다.
function DataProvider({ children }: { children: ReactNode }) {
  // 앱 시작 시 한 번만 불러온다
  const [initial] = useState(loadData)
  // 백업을 가져오면(replaceData) 'corrupt'에서 'ok'로 바뀔 수 있다
  const [loadStatus, setLoadStatus] = useState(initial.status)
  const [data, setData] = useState<AppData>(
    initial.status === 'ok' ? initial.data : createEmptyData(),
  )
  const [saveFailed, setSaveFailed] = useState(false)

  // 가장 최신 데이터. 한 번의 클릭에서 여러 번 바꿔도(예: 여러 권 삭제) 순서대로 반영된다.
  const latest = useRef(data)

  // 데이터를 바꾸는 모든 기능이 거치는 곳: 화면에 반영하고 전체를 저장한다
  const commit = useCallback(
    (update: (prev: AppData) => AppData) => {
      const next = update(latest.current)
      latest.current = next
      setData(next)
      // 저장된 값이 깨져 있으면 덮어쓰지 않는다 (백업 복원 전까지 원본 보호)
      if (loadStatus === 'ok') setSaveFailed(!saveData(next))
    },
    [loadStatus],
  )

  const addBook = useCallback(
    (input: NewBook): Book => {
      const time = now()
      const book: Book = { ...input, id: crypto.randomUUID(), createdAt: time, updatedAt: time }
      commit((prev) => ({ ...prev, books: [...prev.books, book] }))
      return book
    },
    [commit],
  )

  const updateBook = useCallback(
    (id: string, changes: Partial<NewBook>) => {
      commit((prev) => ({
        ...prev,
        books: prev.books.map((book) =>
          book.id === id ? { ...book, ...changes, updatedAt: now() } : book,
        ),
      }))
    },
    [commit],
  )

  const deleteBook = useCallback(
    (id: string) => {
      commit((prev) => ({
        ...prev,
        books: prev.books.filter((book) => book.id !== id),
        quotes: prev.quotes.filter((quote) => quote.bookId !== id),
      }))
    },
    [commit],
  )

  const addQuote = useCallback(
    (input: NewQuote): Quote => {
      const time = now()
      const quote: Quote = { ...input, id: crypto.randomUUID(), createdAt: time, updatedAt: time }
      commit((prev) => ({ ...prev, quotes: [...prev.quotes, quote] }))
      return quote
    },
    [commit],
  )

  const updateQuote = useCallback(
    (id: string, changes: Partial<Omit<NewQuote, 'bookId'>>) => {
      commit((prev) => ({
        ...prev,
        quotes: prev.quotes.map((quote) =>
          quote.id === id ? { ...quote, ...changes, updatedAt: now() } : quote,
        ),
      }))
    },
    [commit],
  )

  const deleteQuote = useCallback(
    (id: string) => {
      commit((prev) => ({ ...prev, quotes: prev.quotes.filter((quote) => quote.id !== id) }))
    },
    [commit],
  )

  const updateSettings = useCallback(
    (changes: Partial<Settings>) => {
      commit((prev) => ({ ...prev, settings: { ...prev.settings, ...changes } }))
    },
    [commit],
  )

  const replaceData = useCallback((next: AppData): boolean => {
    // 백업 복원: 사용자가 확인한 뒤 전체를 바꾼다. 저장된 값이 깨져 있었어도 이제는 덮어쓴다.
    latest.current = next
    setData(next)
    setLoadStatus('ok')
    const saved = saveData(next)
    setSaveFailed(!saved)
    return saved
  }, [])

  const value = useMemo<DataContextValue>(
    () => ({
      data,
      loadStatus,
      saveFailed,
      addBook,
      updateBook,
      deleteBook,
      addQuote,
      updateQuote,
      deleteQuote,
      updateSettings,
      replaceData,
    }),
    [
      data,
      loadStatus,
      saveFailed,
      addBook,
      updateBook,
      deleteBook,
      addQuote,
      updateQuote,
      deleteQuote,
      updateSettings,
      replaceData,
    ],
  )

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>
}

export default DataProvider

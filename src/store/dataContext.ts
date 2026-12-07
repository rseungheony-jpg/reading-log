import { createContext, useContext } from 'react'
import type { AppData, Book, NewBook, NewQuote, Quote, Settings } from '../types'

// 여러 화면이 같은 데이터를 함께 쓰기 위한 통로(Context)와 꺼내 쓰는 함수

export interface DataContextValue {
  data: AppData
  /** 'corrupt'면 저장된 값을 읽지 못한 상태라 저장하지 않는다 */
  loadStatus: 'ok' | 'corrupt'
  /** 마지막 저장이 실패했는지 (용량 초과 등) */
  saveFailed: boolean

  addBook: (input: NewBook) => Book
  updateBook: (id: string, changes: Partial<NewBook>) => void
  /** 책을 지우면 그 책의 문장도 함께 지운다 (PRD 6.2) */
  deleteBook: (id: string) => void

  addQuote: (input: NewQuote) => Quote
  updateQuote: (id: string, changes: Partial<Omit<NewQuote, 'bookId'>>) => void
  deleteQuote: (id: string) => void

  updateSettings: (changes: Partial<Settings>) => void

  /** 데이터 전체를 바꾼다 (백업 가져오기). 저장에 성공하면 true */
  replaceData: (next: AppData) => boolean
}

export const DataContext = createContext<DataContextValue | null>(null)

export function useData(): DataContextValue {
  const value = useContext(DataContext)
  if (value === null) {
    throw new Error('useData는 DataProvider 안에서만 쓸 수 있어요.')
  }
  return value
}

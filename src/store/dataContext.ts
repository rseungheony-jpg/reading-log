import { createContext, useContext } from 'react'
import type { AppData, Book, NewBook, NewQuote, Quote, Settings } from '../types'

// 여러 화면이 같은 데이터를 함께 쓰기 위한 통로(Context)와 꺼내 쓰는 함수

/**
 * idle: 로그인하지 않아서 불러올 기록이 없음
 * loading: 계정의 기록을 DB에서 불러오는 중
 * ok: 불러옴
 * error: 불러오지 못함 (인터넷 끊김 등) → 다시 시도할 수 있다
 */
export type LoadStatus = 'idle' | 'loading' | 'ok' | 'error'

export interface DataContextValue {
  data: AppData
  loadStatus: LoadStatus
  /** 저장하지 못한 변경이 있어서 화면을 저장된 내용으로 되돌렸는지 (확인을 누를 때까지 유지) */
  saveFailed: boolean
  /** 아직 DB에 저장하는 중인 변경이 있는지 */
  saving: boolean

  /** DB에서 다시 불러온다 (불러오기 실패·저장 실패 뒤) */
  reload: () => void
  /** 저장 실패 안내를 닫는다 */
  dismissSaveError: () => void

  // 아래 기능들은 화면에 바로 반영하고, 뒤에서 순서대로 DB에 저장한다.
  // 저장에 실패하면 그 변경은 화면에서도 되돌린다.
  addBook: (input: NewBook) => Book
  updateBook: (id: string, changes: Partial<NewBook>) => void
  /** 책을 지우면 그 책의 문장도 함께 지운다 (PRD 6.2) */
  deleteBook: (id: string) => void

  addQuote: (input: NewQuote) => Quote
  updateQuote: (id: string, changes: Partial<Omit<NewQuote, 'bookId'>>) => void
  deleteQuote: (id: string) => void

  updateSettings: (changes: Partial<Settings>) => void
}

export const DataContext = createContext<DataContextValue | null>(null)

export function useData(): DataContextValue {
  const value = useContext(DataContext)
  if (value === null) {
    throw new Error('useData는 DataProvider 안에서만 쓸 수 있어요.')
  }
  return value
}

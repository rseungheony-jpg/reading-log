// 앱에서 쓰는 데이터의 모양 (PRD 6.1)
// 날짜는 'YYYY-MM-DD', 시각은 ISO 문자열('2026-11-24T09:30:00.000Z')로 저장한다.

/** 읽고 싶은 / 읽는 중 / 다 읽음 */
export type ReadingStatus = 'want' | 'reading' | 'finished'

/** 화면에 보여 줄 상태 이름 (순서: 읽고 싶은 → 읽는 중 → 다 읽음) */
export const STATUS_LABELS: Record<ReadingStatus, string> = {
  want: '읽고 싶은',
  reading: '읽는 중',
  finished: '다 읽음',
}

export const READING_STATUSES: ReadingStatus[] = ['want', 'reading', 'finished']

export type Genre =
  '소설' | '에세이' | '인문' | '사회' | '과학' | '경제·경영' | '자기계발' | '역사' | '예술' | '기타'

/** 감상 최대 글자 수 (PRD US-04, DB 규칙과 같다) */
export const REVIEW_MAX_LENGTH = 10_000

/** 고를 수 있는 장르 목록 (PRD US-06 순서) */
export const GENRES: Genre[] = [
  '소설',
  '에세이',
  '인문',
  '사회',
  '과학',
  '경제·경영',
  '자기계발',
  '역사',
  '예술',
  '기타',
]

export interface Book {
  id: string // 앱이 만드는 고유 ID (UUID)
  title: string // 제목 (필수)
  authors: string[] // 저자 목록
  publisher?: string // 출판사
  coverUrl?: string // 표지 이미지 주소
  isbn?: string // ISBN-13 우선
  pageCount?: number // 쪽수
  source: 'google' | 'manual' // 등록 방법
  googleBooksId?: string // Google Books 고유 ID (중복 확인용)
  status: ReadingStatus
  rating?: number // 1 ~ 5, 1점 단위 (정수)
  review?: string // 감상
  genre?: Genre
  tags: string[] // 자유 태그
  startedAt?: string // 시작일 YYYY-MM-DD
  finishedAt?: string // 완독일 YYYY-MM-DD
  createdAt: string // 등록 시각
  updatedAt: string // 마지막 수정 시각
}

export interface Quote {
  id: string
  bookId: string // 어떤 책의 문장인지 (Book.id)
  text: string // 문장 (필수)
  page?: number // 페이지 번호
  memo?: string // 짧은 메모
  createdAt: string
  updatedAt: string
}

export interface Settings {
  yearlyGoals: Record<string, number> // 예: { "2026": 50 }
  lastBackupAt?: string // 마지막 백업 시각
}

export interface AppData {
  schemaVersion: 1 // 데이터 구조 버전 (나중에 구조가 바뀔 때 변환용)
  books: Book[]
  quotes: Quote[]
  settings: Settings
}

/** 새 책을 만들 때 넘기는 값 (id·등록/수정 시각은 앱이 자동으로 채움) */
export type NewBook = Omit<Book, 'id' | 'createdAt' | 'updatedAt'>

/** 새 문장을 만들 때 넘기는 값 */
export type NewQuote = Omit<Quote, 'id' | 'createdAt' | 'updatedAt'>

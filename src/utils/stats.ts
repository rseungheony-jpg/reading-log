import type { Book } from '../types'
import { todayString } from './date'

// 통계 계산 모음 (PRD 6.5)
// 통계에는 '다 읽음' 상태이고 완독일(finishedAt)이 있는 책만 들어간다.

/** 올해 연도 ("2026"). 컴퓨터 시간대(한국 시간) 기준 */
export function currentYear(): string {
  return todayString().slice(0, 4)
}

/** 그 해에 다 읽은 책: '다 읽음'이고 완독일의 연도가 year인 책 (PRD 6.5 연간 달성 권수) */
export function finishedBooksInYear(books: Book[], year: string): Book[] {
  return books.filter((book) => book.status === 'finished' && book.finishedAt?.slice(0, 4) === year)
}

/** 완독일의 월(1~12). 완독일이 YYYY-MM-DD 모양이 아니면 0 */
function finishedMonth(book: Book): number {
  const month = Number(book.finishedAt?.slice(5, 7))
  return Number.isInteger(month) && month >= 1 && month <= 12 ? month : 0
}

/** 그 해 1~12월에 다 읽은 권수 (배열 0번 = 1월). PRD 6.5 월별 완독 권수 */
export function monthlyFinishedCounts(books: Book[], year: string): number[] {
  const counts = Array.from({ length: 12 }, () => 0)
  for (const book of finishedBooksInYear(books, year)) {
    const month = finishedMonth(book)
    if (month > 0) counts[month - 1] += 1
  }
  return counts
}

/** 그 해 그 달(1~12)에 다 읽은 책. 먼저 다 읽은 책이 위 (같은 날이면 제목순) */
export function finishedBooksInMonth(books: Book[], year: string, month: number): Book[] {
  return finishedBooksInYear(books, year)
    .filter((book) => finishedMonth(book) === month)
    .sort(
      (a, b) =>
        (a.finishedAt ?? '').localeCompare(b.finishedAt ?? '') ||
        a.title.localeCompare(b.title, 'ko'),
    )
}

/** 통계에서 고를 수 있는 연도: 올해 + 다 읽은 책이 있는 연도 (최근 해가 위) */
export function statsYears(books: Book[]): string[] {
  const years = new Set([currentYear()])
  for (const book of books) {
    const year = book.finishedAt?.slice(0, 4)
    if (book.status === 'finished' && year && /^\d{4}$/.test(year)) years.add(year)
  }
  return [...years].sort().reverse()
}

/** '다 읽음'인데 완독일이 없어서 통계에서 빠진 책 수 (PRD 6.5) */
export function countFinishedWithoutDate(books: Book[]): number {
  return books.filter((book) => book.status === 'finished' && !book.finishedAt).length
}

/**
 * 목표 달성률(%). 목표를 넘기면 100보다 커진다 (PRD US-09).
 * 소수점은 버린다 → 목표에 딱 닿기 전에는 100%로 보이지 않는다 (예: 199/200권은 99%).
 */
export function goalPercent(done: number, goal: number): number {
  return Math.floor((done / goal) * 100)
}

/** 목표 권수로 쓸 수 있는 범위 (PRD US-09) */
export const GOAL_MIN = 1
export const GOAL_MAX = 999

/**
 * 저장된 목표가 쓸 수 있는 값(1~999 정수)이면 그대로, 아니면 undefined(목표 없음).
 * 설정 화면은 이 범위만 저장하지만, 나중에 백업 파일(M15)에서 0 같은 값이 들어와도
 * 홈에 "0권 중 3권 (Infinity%)"처럼 보이지 않게 한 번 더 거른다.
 */
export function validGoal(value: unknown): number | undefined {
  return typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= GOAL_MIN &&
    value <= GOAL_MAX
    ? value
    : undefined
}

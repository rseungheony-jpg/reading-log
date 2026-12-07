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

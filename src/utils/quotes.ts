import type { Quote } from '../types'

/**
 * 문장 목록을 페이지 번호순으로 정렬한다 (PRD US-05).
 * - 페이지 번호가 작은 문장이 앞
 * - 페이지 번호가 없는 문장은 맨 뒤
 * - 페이지가 같으면(또는 둘 다 없으면) 먼저 저장한 문장이 앞
 * 원래 배열은 건드리지 않고 정렬한 새 배열을 돌려준다.
 */
export function sortQuotesByPage(quotes: Quote[]): Quote[] {
  return [...quotes].sort((a, b) => {
    if (a.page !== b.page) {
      if (a.page === undefined) return 1
      if (b.page === undefined) return -1
      return a.page - b.page
    }
    return a.createdAt.localeCompare(b.createdAt)
  })
}

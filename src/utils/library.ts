import type { Book, Genre } from '../types'
import { tagKey } from './tags'

/** 책장 정렬 방법: 최근 추가순(기본) / 완독일순 / 별점순 (PRD US-07) */
export type LibrarySort = 'recent' | 'finished' | 'rating'

export const LIBRARY_SORTS: { value: LibrarySort; label: string }[] = [
  { value: 'recent', label: '최근 추가순' },
  { value: 'finished', label: '완독일순' },
  { value: 'rating', label: '별점순' },
]

/** 책장에서 책을 거르는 조건 (빈 값이면 그 조건은 쓰지 않는다) */
export interface LibraryFilter {
  /** 제목·저자 검색어 */
  query: string
  genre?: Genre
  tag?: string
}

/** 검색어가 제목이나 저자 중 하나에 들어 있는지 (영어 대소문자 무시, 앞뒤 빈칸 무시) */
function matchesQuery(book: Book, query: string): boolean {
  const needle = query.trim().toLowerCase()
  if (needle === '') return true
  return [book.title, ...book.authors].some((text) => text.toLowerCase().includes(needle))
}

/** 검색어·장르·태그 조건에 맞는 책만 남긴다 */
export function filterBooks(books: Book[], filter: LibraryFilter): Book[] {
  const wantedTag = filter.tag ? tagKey(filter.tag) : ''
  return books.filter(
    (book) =>
      matchesQuery(book, filter.query) &&
      (!filter.genre || book.genre === filter.genre) &&
      (wantedTag === '' || book.tags.some((tag) => tagKey(tag) === wantedTag)),
  )
}

/** 최근에 추가한 책이 앞에 온다 */
function byNewest(a: Book, b: Book): number {
  return b.createdAt.localeCompare(a.createdAt)
}

/**
 * 정해진 방법으로 정렬한 새 목록을 돌려준다 (원래 목록은 그대로 둔다).
 * - 완독일순: 최근에 다 읽은 책이 앞, 완독일이 없는 책은 맨 뒤
 * - 별점순: 별점이 높은 책이 앞, 별점이 없는 책은 맨 뒤
 * - 날짜·별점이 같으면 최근에 추가한 책이 앞
 */
export function sortBooks(books: Book[], sort: LibrarySort): Book[] {
  const sorted = [...books]
  if (sort === 'finished') {
    sorted.sort((a, b) => {
      if (a.finishedAt === b.finishedAt) return byNewest(a, b)
      if (!a.finishedAt) return 1
      if (!b.finishedAt) return -1
      return b.finishedAt.localeCompare(a.finishedAt)
    })
  } else if (sort === 'rating') {
    // 별점이 없으면 0점으로 보고 맨 뒤로 보낸다 (별점은 1~5)
    sorted.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || byNewest(a, b))
  } else {
    sorted.sort(byNewest)
  }
  return sorted
}

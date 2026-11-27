import type { Book } from '../types'

/** "978-89-374-6037-8" → "9788937460378" (숫자와 X만 남기고 대문자로) */
export function normalizeIsbn(isbn: string): string {
  return isbn.replace(/[^0-9Xx]/g, '').toUpperCase()
}

/**
 * 이미 책장에 있는 같은 책을 찾는다 (PRD US-01).
 * 같은 Google Books ID이거나, 같은 ISBN이면 같은 책으로 본다. 없으면 undefined.
 */
export function findSameBook(
  books: Book[],
  target: { googleBooksId?: string; isbn?: string },
): Book | undefined {
  const isbn = target.isbn ? normalizeIsbn(target.isbn) : ''
  return books.find(
    (book) =>
      (target.googleBooksId !== undefined && book.googleBooksId === target.googleBooksId) ||
      (isbn !== '' && book.isbn !== undefined && normalizeIsbn(book.isbn) === isbn),
  )
}

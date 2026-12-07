import { Link } from 'react-router-dom'
import BookCover from './BookCover'
import type { Book } from '../types'
import styles from './BookList.module.css'

interface BookListProps {
  books: Book[]
  /** 저자 아래에 덧붙일 한 줄씩의 정보 (예: "2026-11-01부터", "★ 4") */
  details?: (book: Book) => string[]
}

// 작은 표지 + 제목 + 저자 + 덧붙인 정보가 한 줄씩 쌓이는 책 목록. 누르면 책 상세로 간다.
// 홈의 '읽는 중', 통계의 '그 달에 읽은 책'에서 함께 쓴다.
function BookList({ books, details }: BookListProps) {
  return (
    <ul className={styles.list}>
      {books.map((book) => (
        <li key={book.id}>
          <Link to={`/books/${book.id}`} className={styles.item}>
            <BookCover title={book.title} coverUrl={book.coverUrl} width={56} />
            <span className={styles.info}>
              <span className={styles.title}>{book.title}</span>
              {book.authors.length > 0 && (
                <span className={styles.meta}>{book.authors.join(', ')}</span>
              )}
              {details?.(book).map((line) => (
                <span key={line} className={styles.meta}>
                  {line}
                </span>
              ))}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}

export default BookList

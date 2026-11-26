import { Link } from 'react-router-dom'
import BookCover from './BookCover'
import type { Book } from '../types'
import styles from './BookCard.module.css'

interface BookCardProps {
  book: Book
}

// 책장에 꽂히는 책 카드 한 장: 표지 · 제목 · 저자 · 별점. 누르면 책 상세 화면으로 간다.
function BookCard({ book }: BookCardProps) {
  return (
    <Link to={`/books/${book.id}`} className={styles.card} data-testid="book-card">
      <BookCover title={book.title} coverUrl={book.coverUrl} width="fill" />
      <h2 className={styles.title}>{book.title}</h2>
      {book.authors.length > 0 && <p className={styles.authors}>{book.authors.join(', ')}</p>}
      {book.rating !== undefined && (
        <p className={styles.rating} aria-label={`별점 ${book.rating}점`}>
          ★ {book.rating}
        </p>
      )}
    </Link>
  )
}

export default BookCard

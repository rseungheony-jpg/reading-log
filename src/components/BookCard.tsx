import BookCover from './BookCover'
import type { Book } from '../types'
import styles from './BookCard.module.css'

interface BookCardProps {
  book: Book
}

// 책장에 꽂히는 책 카드 한 장: 표지 · 제목 · 저자 · 별점
// (카드를 눌러 상세 화면으로 가는 연결은 상세 화면을 만드는 M5에서 추가)
function BookCard({ book }: BookCardProps) {
  return (
    <article className={styles.card} data-testid="book-card">
      <BookCover title={book.title} coverUrl={book.coverUrl} width="fill" />
      <h2 className={styles.title}>{book.title}</h2>
      {book.authors.length > 0 && <p className={styles.authors}>{book.authors.join(', ')}</p>}
      {book.rating !== undefined && (
        <p className={styles.rating} aria-label={`별점 ${book.rating}점`}>
          ★ {book.rating}
        </p>
      )}
    </article>
  )
}

export default BookCard

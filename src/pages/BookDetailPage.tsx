import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import BookCover from '../components/BookCover'
import BookNotFound from '../components/BookNotFound'
import ConfirmDialog from '../components/ConfirmDialog'
import { useData } from '../store/dataContext'
import { STATUS_LABELS } from '../types'
import button from '../components/Button.module.css'
import styles from './BookDetailPage.module.css'

// 책 상세 화면: 책 정보 보기 + 수정·삭제
// (상태 바꾸기는 M6, 별점·감상은 M7, 문장 수집은 M8에서 추가)
function BookDetailPage() {
  const { id } = useParams()
  const { data, deleteBook } = useData()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)

  const book = data.books.find((item) => item.id === id)
  if (!book) return <BookNotFound />

  const quoteCount = data.quotes.filter((quote) => quote.bookId === book.id).length
  // "김영하 · 문학동네 · 320쪽"처럼 있는 정보만 이어 붙인다
  const meta = [
    book.authors.join(', '),
    book.publisher,
    book.pageCount !== undefined ? `${book.pageCount}쪽` : undefined,
  ].filter(Boolean)

  const bookId = book.id

  function handleDelete() {
    deleteBook(bookId)
    // 뒤로 가기로 지운 책 화면에 다시 오지 않도록 현재 기록을 바꿔 끼운다
    navigate('/library', { replace: true })
  }

  return (
    <article className={styles.page}>
      <div className={styles.top}>
        <div className={styles.cover}>
          <BookCover title={book.title} coverUrl={book.coverUrl} width={160} />
        </div>

        <div className={styles.info}>
          <h1 className={styles.title}>{book.title}</h1>
          {meta.length > 0 && <p className={styles.meta}>{meta.join(' · ')}</p>}

          <dl className={styles.details}>
            <div className={styles.row}>
              <dt>상태</dt>
              <dd>
                <span className={styles.status}>{STATUS_LABELS[book.status]}</span>
              </dd>
            </div>
            <div className={styles.row}>
              <dt>시작일</dt>
              <dd>{book.startedAt ?? '-'}</dd>
            </div>
            <div className={styles.row}>
              <dt>완독일</dt>
              <dd>{book.finishedAt ?? '-'}</dd>
            </div>
            <div className={styles.row}>
              <dt>장르</dt>
              <dd>{book.genre ?? '-'}</dd>
            </div>
            <div className={styles.row}>
              <dt>태그</dt>
              <dd>
                {book.tags.length === 0 ? (
                  '-'
                ) : (
                  <ul className={styles.tags}>
                    {book.tags.map((tag) => (
                      <li key={tag} className={styles.tag}>
                        #{tag}
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </div>
          </dl>

          <div className={button.row}>
            <Link to={`/books/${book.id}/edit`} className={button.secondary}>
              수정
            </Link>
            <button type="button" className={button.danger} onClick={() => setConfirmOpen(true)}>
              삭제
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="이 책을 삭제할까요?"
        confirmLabel="삭제"
        onConfirm={handleDelete}
        onCancel={() => setConfirmOpen(false)}
      >
        <p>
          <strong>{book.title}</strong>과(와) 이 책에서 수집한 문장 {quoteCount}개가 함께 삭제돼요.
        </p>
        <p>삭제한 뒤에는 되돌릴 수 없어요.</p>
      </ConfirmDialog>
    </article>
  )
}

export default BookDetailPage

import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import BookCover from '../components/BookCover'
import BookNotFound from '../components/BookNotFound'
import ConfirmDialog from '../components/ConfirmDialog'
import QuoteSection from '../components/QuoteSection'
import StarRating from '../components/StarRating'
import StatusSelector from '../components/StatusSelector'
import GenreSelect from '../components/GenreSelect'
import TagInput from '../components/TagInput'
import { useData } from '../store/dataContext'
import type { ReadingStatus } from '../types'
import {
  getDateInputError,
  getDateOrderError,
  isIncompleteDateInput,
  todayString,
} from '../utils/date'
import { applyStatusChange } from '../utils/readingStatus'
import { collectTags, uniqueTags } from '../utils/tags'
import button from '../components/Button.module.css'
import styles from './BookDetailPage.module.css'

type DateField = 'startedAt' | 'finishedAt'

/** 검사를 통과하지 못해 아직 저장하지 않은 날짜 입력값 */
interface PendingDates {
  bookId: string
  startedAt: string
  finishedAt: string
  /** 연·월·일 중 일부만 지워서 덜 채운 칸 */
  incomplete: Record<DateField, boolean>
}

const NOT_INCOMPLETE: Record<DateField, boolean> = { startedAt: false, finishedAt: false }

/** 감상 최대 글자 수 (PRD US-04) */
const REVIEW_MAX_LENGTH = 10_000

/** 감상 입력이 이만큼(밀리초) 멈추면 저장한다 */
const REVIEW_SAVE_DELAY_MS = 1000

interface ReviewEditorProps {
  /** 저장된 감상 */
  saved: string
  onSave: (review: string | undefined) => void
}

// 감상 칸: 글자마다 DB에 저장하지 않고, 입력이 1초 멈추거나 칸을 벗어날 때 한 번만 저장한다.
// (책마다 key로 새로 만든다)
function ReviewEditor({ saved, onSave }: ReviewEditorProps) {
  // 아직 저장하지 않은 입력값. null이면 저장된 감상을 그대로 보여 준다
  const [draft, setDraft] = useState<string | null>(null)
  const unsaved = useRef<string | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const save = useRef(onSave)
  useEffect(() => {
    save.current = onSave
  }, [onSave])

  /** 기다리던 입력을 지금 저장한다. 다 지우면 감상 없음(undefined)으로 저장 */
  const flush = useRef(() => {
    window.clearTimeout(timer.current)
    if (unsaved.current === null) return
    const text = unsaved.current
    unsaved.current = null
    save.current(text || undefined)
  })

  // 다른 화면으로 옮겨 가도 쓰던 감상은 저장한다
  useEffect(() => {
    const flushNow = flush.current
    return () => flushNow()
  }, [])

  function handleChange(text: string) {
    setDraft(text)
    unsaved.current = text
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      flush.current()
      // 저장한 뒤에는 저장된 값을 보여 준다 (저장에 실패하면 저장된 내용으로 돌아간다)
      setDraft(null)
    }, REVIEW_SAVE_DELAY_MS)
  }

  function handleBlur() {
    flush.current()
    setDraft(null)
  }

  const value = draft ?? saved

  return (
    <>
      <textarea
        id="review"
        className={styles.review}
        value={value}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={handleBlur}
        maxLength={REVIEW_MAX_LENGTH}
        rows={8}
        placeholder="이 책을 읽고 느낀 점을 자유롭게 적어 보세요. 쓰는 대로 바로 저장돼요."
        aria-describedby="review-count"
      />
      <p id="review-count" className={styles.count}>
        {value.length.toLocaleString()} / {REVIEW_MAX_LENGTH.toLocaleString()}자
      </p>
    </>
  )
}

// 책 상세 화면: 책 정보 보기 + 상태·날짜·별점·감상 + 수정·삭제
// 상태와 관계없이 별점·감상을 언제든 쓸 수 있다. 아래에 수집한 문장 영역(QuoteSection)이 이어진다
function BookDetailPage() {
  const { id } = useParams()
  const { data, updateBook, deleteBook } = useData()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  // 날짜 칸은 올바른 값이면 바로 저장하고, 잘못된 값이면 저장하지 않고 여기에만 담아 둔다
  const [pending, setPending] = useState<PendingDates | null>(null)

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
  const review = book.review ?? ''

  // 화면에 보이는 날짜: 저장 못 한 입력값이 있으면 그것, 없으면 저장된 값
  const draft = pending?.bookId === bookId ? pending : null
  const startedAt = draft ? draft.startedAt : (book.startedAt ?? '')
  const finishedAt = draft ? draft.finishedAt : (book.finishedAt ?? '')
  const incomplete = draft ? draft.incomplete : NOT_INCOMPLETE
  const startedAtError = getDateInputError(startedAt, incomplete.startedAt)
  const finishedAtError = getDateInputError(finishedAt, incomplete.finishedAt)
  const dateOrderError = getDateOrderError(startedAt, finishedAt)

  // 화살표 함수로 만들어서 위에서 확인한 "책이 있다"는 사실이 함수 안에서도 이어지게 한다
  const handleStatusChange = (status: ReadingStatus) => {
    updateBook(bookId, applyStatusChange(book, status, todayString()))
    // 저장 못 한 날짜 입력값은 버리고, 방금 저장된 날짜를 보여 준다
    setPending(null)
  }

  function handleDateChange(field: DateField, input: HTMLInputElement) {
    const next = { startedAt, finishedAt, [field]: input.value }
    const nextIncomplete = { ...incomplete, [field]: isIncompleteDateInput(input) }
    const valid =
      !getDateInputError(next.startedAt, nextIncomplete.startedAt) &&
      !getDateInputError(next.finishedAt, nextIncomplete.finishedAt) &&
      !getDateOrderError(next.startedAt, next.finishedAt)

    if (valid) {
      // 정말로 비운 칸만 undefined로 저장해서 날짜를 지운다 (덜 채운 칸은 위에서 걸러진다)
      updateBook(bookId, {
        startedAt: next.startedAt || undefined,
        finishedAt: next.finishedAt || undefined,
      })
      setPending(null)
    } else {
      setPending({ bookId, ...next, incomplete: nextIncomplete })
    }
  }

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
            <div className={`${styles.row} ${styles.controlRow}`}>
              <dt>상태</dt>
              <dd>
                <StatusSelector value={book.status} onChange={handleStatusChange} />
              </dd>
            </div>
            <div className={`${styles.row} ${styles.controlRow}`}>
              <dt>
                <label htmlFor="detail-startedAt">시작일</label>
              </dt>
              <dd>
                <input
                  id="detail-startedAt"
                  className={styles.dateInput}
                  type="date"
                  max={finishedAt && !finishedAtError ? finishedAt : '9999-12-31'}
                  value={startedAt}
                  onChange={(e) => handleDateChange('startedAt', e.target)}
                  aria-invalid={Boolean(startedAtError || dateOrderError)}
                  aria-describedby={
                    startedAtError
                      ? 'detail-startedAt-error'
                      : dateOrderError
                        ? 'detail-date-order-error'
                        : undefined
                  }
                />
                {startedAtError && (
                  <p id="detail-startedAt-error" className={styles.error}>
                    {startedAtError}
                  </p>
                )}
              </dd>
            </div>
            <div className={`${styles.row} ${styles.controlRow}`}>
              <dt>
                <label htmlFor="detail-finishedAt">완독일</label>
              </dt>
              <dd>
                <input
                  id="detail-finishedAt"
                  className={styles.dateInput}
                  type="date"
                  min={startedAt && !startedAtError ? startedAt : undefined}
                  max="9999-12-31"
                  value={finishedAt}
                  onChange={(e) => handleDateChange('finishedAt', e.target)}
                  aria-invalid={Boolean(finishedAtError || dateOrderError)}
                  aria-describedby={
                    finishedAtError
                      ? 'detail-finishedAt-error'
                      : dateOrderError
                        ? 'detail-date-order-error'
                        : undefined
                  }
                />
                {finishedAtError && (
                  <p id="detail-finishedAt-error" className={styles.error}>
                    {finishedAtError}
                  </p>
                )}
                {dateOrderError && (
                  <p id="detail-date-order-error" className={styles.error}>
                    {dateOrderError} 바로잡기 전까지 날짜는 저장되지 않아요.
                  </p>
                )}
                {/* PRD 6.5: 완독일이 없는 '다 읽음' 책은 통계에서 빠진다 */}
                {book.status === 'finished' && !book.finishedAt && (
                  <p className={styles.statsHint}>완독일을 입력하면 통계에 반영돼요.</p>
                )}
              </dd>
            </div>
            <div className={`${styles.row} ${styles.controlRow}`}>
              <dt>별점</dt>
              <dd>
                <StarRating
                  value={book.rating}
                  onChange={(rating) => updateBook(bookId, { rating })}
                />
              </dd>
            </div>
            <div className={`${styles.row} ${styles.controlRow}`}>
              <dt>
                <label htmlFor="detail-genre">장르</label>
              </dt>
              <dd>
                {/* 고르는 즉시 저장한다. "선택 안 함"은 장르 없음(undefined) */}
                <GenreSelect
                  id="detail-genre"
                  className={styles.select}
                  value={book.genre}
                  onChange={(genre) => updateBook(bookId, { genre })}
                />
              </dd>
            </div>
            <div className={`${styles.row} ${styles.controlRow}`}>
              <dt>
                <label htmlFor="detail-tags">태그</label>
              </dt>
              <dd className={styles.tagCell}>
                {/* 태그를 붙이거나 지우는 즉시 저장한다 */}
                <TagInput
                  // 다른 책으로 옮겨 가면 쓰던 글자를 비운다
                  key={bookId}
                  id="detail-tags"
                  // 예전에 "#성장"·"SF"와 "sf"처럼 저장된 태그도 정리해서 보여 준다
                  value={uniqueTags(book.tags)}
                  onChange={(tags) => updateBook(bookId, { tags })}
                  suggestions={collectTags(data.books)}
                />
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

      <section className={styles.section} aria-labelledby="review-heading">
        <h2 id="review-heading" className={styles.sectionTitle}>
          <label htmlFor="review">감상</label>
        </h2>
        <ReviewEditor
          key={bookId}
          saved={review}
          onSave={(text) => updateBook(bookId, { review: text })}
        />
      </section>

      {/* key: 다른 책으로 옮겨 가면 열려 있던 문장 입력 칸을 닫고 새로 시작한다 */}
      <QuoteSection key={bookId} bookId={bookId} />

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

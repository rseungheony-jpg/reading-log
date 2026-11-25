import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import BookCover from '../components/BookCover'
import { useData } from '../store/dataContext'
import type { Book } from '../types'
import styles from './AddBookPage.module.css'

const EMPTY_FORM = { title: '', authors: '', publisher: '', pageCount: '', coverUrl: '' }

/** "김영하, 정세랑" → ['김영하', '정세랑'] */
function splitAuthors(text: string): string[] {
  return text
    .split(',')
    .map((name) => name.trim())
    .filter((name) => name !== '')
}

function isWebAddress(text: string): boolean {
  return /^https?:\/\/\S+$/i.test(text)
}

// 책 추가 화면 (M3: 직접 입력만. 도서 검색은 M9에서 추가)
function AddBookPage() {
  const { addBook } = useData()
  const [form, setForm] = useState(EMPTY_FORM)
  const [savedBook, setSavedBook] = useState<Book | null>(null)

  const title = form.title.trim()
  const coverUrl = form.coverUrl.trim()

  // 입력값 검사
  const titleMissing = title === ''
  const pageCountError =
    form.pageCount !== '' && Number(form.pageCount) < 1 ? '쪽수는 1 이상의 숫자로 입력해 주세요.' : ''
  const coverUrlError =
    coverUrl !== '' && !isWebAddress(coverUrl)
      ? '표지 주소는 http:// 또는 https://로 시작해야 해요.'
      : ''
  const canSave = !titleMissing && !pageCountError && !coverUrlError

  function setField(name: keyof typeof EMPTY_FORM, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) return

    const book = addBook({
      title,
      authors: splitAuthors(form.authors),
      publisher: form.publisher.trim() || undefined,
      pageCount: form.pageCount === '' ? undefined : Number(form.pageCount),
      coverUrl: coverUrl || undefined,
      source: 'manual',
      status: 'want',
      tags: [],
    })
    setSavedBook(book)
  }

  function handleAddAnother() {
    setForm(EMPTY_FORM)
    setSavedBook(null)
  }

  if (savedBook) {
    return (
      <>
        <h1 className={styles.heading}>책 추가</h1>
        <section className={styles.done} aria-live="polite">
          <BookCover title={savedBook.title} coverUrl={savedBook.coverUrl} width={120} />
          <div className={styles.doneInfo}>
            <p className={styles.doneMessage}>책장에 추가했어요.</p>
            <p className={styles.doneTitle}>{savedBook.title}</p>
            {savedBook.authors.length > 0 && <p className={styles.doneMeta}>{savedBook.authors.join(', ')}</p>}
            <div className={styles.actions}>
              <button type="button" className={styles.primary} onClick={handleAddAnother}>
                하나 더 추가
              </button>
              <Link to="/library" className={styles.secondary}>
                내 책장으로
              </Link>
            </div>
          </div>
        </section>
      </>
    )
  }

  return (
    <>
      <h1 className={styles.heading}>책 추가</h1>
      <p className={styles.lead}>책 정보를 직접 입력해 주세요. 제목만 꼭 필요해요.</p>

      <div className={styles.body}>
        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label htmlFor="title" className={styles.label}>
              제목 <span className={styles.required}>(필수)</span>
            </label>
            <input
              id="title"
              className={styles.input}
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              maxLength={200}
              required
              aria-describedby={titleMissing ? 'title-hint' : undefined}
              autoFocus
            />
            {titleMissing && (
              <p id="title-hint" className={styles.hint}>
                제목을 입력해 주세요.
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="authors" className={styles.label}>
              저자
            </label>
            <input
              id="authors"
              className={styles.input}
              value={form.authors}
              onChange={(e) => setField('authors', e.target.value)}
              placeholder="여러 명이면 쉼표(,)로 나눠 주세요"
              maxLength={200}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="publisher" className={styles.label}>
              출판사
            </label>
            <input
              id="publisher"
              className={styles.input}
              value={form.publisher}
              onChange={(e) => setField('publisher', e.target.value)}
              maxLength={100}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="pageCount" className={styles.label}>
              쪽수
            </label>
            <input
              id="pageCount"
              className={`${styles.input} ${styles.short}`}
              value={form.pageCount}
              // 숫자가 아닌 글자는 입력되지 않게 걸러 낸다
              onChange={(e) => setField('pageCount', e.target.value.replace(/\D/g, ''))}
              inputMode="numeric"
              maxLength={5}
              aria-invalid={Boolean(pageCountError)}
              aria-describedby={pageCountError ? 'pageCount-error' : undefined}
            />
            {pageCountError && (
              <p id="pageCount-error" className={styles.error}>
                {pageCountError}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor="coverUrl" className={styles.label}>
              표지 이미지 주소
            </label>
            <input
              id="coverUrl"
              className={styles.input}
              type="url"
              value={form.coverUrl}
              onChange={(e) => setField('coverUrl', e.target.value)}
              placeholder="https://..."
              aria-invalid={Boolean(coverUrlError)}
              aria-describedby={coverUrlError ? 'coverUrl-error' : undefined}
            />
            {coverUrlError && (
              <p id="coverUrl-error" className={styles.error}>
                {coverUrlError}
              </p>
            )}
          </div>

          <button type="submit" className={styles.primary} disabled={!canSave}>
            저장
          </button>
        </form>

        <aside className={styles.preview} aria-label="표지 미리보기">
          <p className={styles.previewLabel}>표지 미리보기</p>
          <BookCover
            title={title || '제목 없음'}
            coverUrl={coverUrlError ? undefined : coverUrl || undefined}
            width={120}
          />
        </aside>
      </div>
    </>
  )
}

export default AddBookPage

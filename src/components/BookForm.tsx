import { useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import BookCover from './BookCover'
import GenreSelect from './GenreSelect'
import TagInput from './TagInput'
import { useData } from '../store/dataContext'
import type { Book, Genre } from '../types'
import { getDateInputError, getDateOrderError, isIncompleteDateInput } from '../utils/date'
import { addTags, collectTags, uniqueTags } from '../utils/tags'
import styles from './BookForm.module.css'

/** 폼에서 저장 버튼을 누르면 넘겨주는 값 (빈 칸은 undefined) */
export interface BookFormValues {
  title: string
  authors: string[]
  publisher?: string
  pageCount?: number
  coverUrl?: string
  genre?: Genre
  tags: string[]
  startedAt?: string
  finishedAt?: string
}

/** 입력 칸에 들어 있는 글자들 (모두 문자열로 다룬다) */
interface FormState {
  title: string
  authors: string
  publisher: string
  pageCount: string
  coverUrl: string
  startedAt: string
  finishedAt: string
}

/** 이미 있는 책 정보로 입력 칸을 채운다 (없으면 빈 칸) */
function toFormState(book?: Book): FormState {
  return {
    title: book?.title ?? '',
    authors: book?.authors.join(', ') ?? '',
    publisher: book?.publisher ?? '',
    pageCount: book?.pageCount === undefined ? '' : String(book.pageCount),
    coverUrl: book?.coverUrl ?? '',
    startedAt: book?.startedAt ?? '',
    finishedAt: book?.finishedAt ?? '',
  }
}

/** "김영하, 정세랑" → ['김영하', '정세랑'] (빈 칸·같은 값은 뺀다) */
function splitList(text: string): string[] {
  const items = text
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '')
  return [...new Set(items)]
}

function isWebAddress(text: string): boolean {
  return /^https?:\/\/\S+$/i.test(text)
}

interface BookFormProps {
  /** 수정할 책. 없으면 빈 폼으로 시작한다 */
  initialBook?: Book
  /** 새 책을 추가할 때 제목 칸에 미리 넣어 둘 글자 (예: 검색하던 검색어) */
  initialTitle?: string
  /** true면 장르·태그·날짜 칸도 보여 준다 (수정 화면) */
  showDetails?: boolean
  submitLabel: string
  onSubmit: (values: BookFormValues) => void
  /** 저장 버튼 옆에 둘 버튼 (예: 취소) */
  extraActions?: ReactNode
}

// 책 정보 입력 폼 + 표지 미리보기. 책 추가 화면과 책 수정 화면이 함께 쓴다.
function BookForm({
  initialBook,
  initialTitle,
  showDetails = false,
  submitLabel,
  onSubmit,
  extraActions,
}: BookFormProps) {
  const [form, setForm] = useState(() => {
    const state = toFormState(initialBook)
    return initialTitle && !initialBook ? { ...state, title: initialTitle } : state
  })
  // 장르·태그는 글자가 아니라 정해진 값·목록이라 따로 담는다
  const [genre, setGenre] = useState<Genre | undefined>(initialBook?.genre)
  const [tags, setTags] = useState<string[]>(() => uniqueTags(initialBook?.tags ?? []))
  // 태그 칸에 쓰고 아직 붙이지 않은 글자 (저장할 때 함께 붙인다)와, 그때 붙이지 못한 이유
  const [tagDraft, setTagDraft] = useState('')
  const [tagError, setTagError] = useState('')
  const { data } = useData()
  // 날짜 칸에서 연·월·일 중 일부만 지운 상태인지 (이때 값은 빈칸으로 들어와서 따로 기억한다)
  const [incompleteDates, setIncompleteDates] = useState({ startedAt: false, finishedAt: false })

  const title = form.title.trim()
  const coverUrl = form.coverUrl.trim()

  // 입력값 검사
  const titleMissing = title === ''
  const pageCountError =
    form.pageCount !== '' && Number(form.pageCount) < 1
      ? '쪽수는 1 이상의 숫자로 입력해 주세요.'
      : ''
  const coverUrlError =
    coverUrl !== '' && !isWebAddress(coverUrl)
      ? '표지 주소는 http:// 또는 https://로 시작해야 해요.'
      : ''
  const startedAtError = getDateInputError(form.startedAt, incompleteDates.startedAt)
  const finishedAtError = getDateInputError(form.finishedAt, incompleteDates.finishedAt)
  const dateOrderError = getDateOrderError(form.startedAt, form.finishedAt)
  const canSave =
    !titleMissing &&
    !pageCountError &&
    !coverUrlError &&
    !startedAtError &&
    !finishedAtError &&
    !dateOrderError

  function setField(name: keyof FormState, value: string) {
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  function setDateField(name: 'startedAt' | 'finishedAt', input: HTMLInputElement) {
    setField(name, input.value)
    setIncompleteDates((prev) => ({ ...prev, [name]: isIncompleteDateInput(input) }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) return

    // 태그 칸에 남은 글자도 태그로 붙여서 저장한다. 붙일 수 없는 글자(너무 긺 등)가 있으면 저장하지 않고 알려 준다
    const tagResult = addTags(tags, tagDraft.split(','))
    if (tagResult.failed.length > 0) {
      setTagError(tagResult.message)
      document.getElementById('tags')?.focus()
      return
    }

    onSubmit({
      title,
      authors: splitList(form.authors),
      publisher: form.publisher.trim() || undefined,
      pageCount: form.pageCount === '' ? undefined : Number(form.pageCount),
      coverUrl: coverUrl || undefined,
      genre,
      tags: tagResult.tags,
      startedAt: form.startedAt || undefined,
      finishedAt: form.finishedAt || undefined,
    })
  }

  return (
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

        {showDetails && (
          <>
            <div className={styles.field}>
              <label htmlFor="genre" className={styles.label}>
                장르
              </label>
              <GenreSelect
                id="genre"
                className={`${styles.input} ${styles.short}`}
                value={genre}
                onChange={setGenre}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="tags" className={styles.label}>
                태그
              </label>
              <TagInput
                id="tags"
                value={tags}
                onChange={setTags}
                suggestions={collectTags(data.books)}
                onDraftChange={(draft) => {
                  setTagDraft(draft)
                  setTagError('')
                }}
                error={tagError}
              />
            </div>

            <div className={styles.dates}>
              <div className={styles.field}>
                <label htmlFor="startedAt" className={styles.label}>
                  시작일
                </label>
                <input
                  id="startedAt"
                  className={styles.input}
                  type="date"
                  // 연도를 5자리 이상 넣지 못하게 막는다
                  max="9999-12-31"
                  value={form.startedAt}
                  onChange={(e) => setDateField('startedAt', e.target)}
                  aria-invalid={Boolean(startedAtError || dateOrderError)}
                  aria-describedby={
                    startedAtError
                      ? 'startedAt-error'
                      : dateOrderError
                        ? 'date-order-error'
                        : undefined
                  }
                />
                {startedAtError && (
                  <p id="startedAt-error" className={styles.error}>
                    {startedAtError}
                  </p>
                )}
              </div>
              <div className={styles.field}>
                <label htmlFor="finishedAt" className={styles.label}>
                  완독일
                </label>
                <input
                  id="finishedAt"
                  className={styles.input}
                  type="date"
                  max="9999-12-31"
                  value={form.finishedAt}
                  onChange={(e) => setDateField('finishedAt', e.target)}
                  aria-invalid={Boolean(finishedAtError || dateOrderError)}
                  aria-describedby={
                    finishedAtError
                      ? 'finishedAt-error'
                      : dateOrderError
                        ? 'date-order-error'
                        : undefined
                  }
                />
                {finishedAtError && (
                  <p id="finishedAt-error" className={styles.error}>
                    {finishedAtError}
                  </p>
                )}
              </div>
            </div>
            {dateOrderError && (
              <p id="date-order-error" className={styles.error}>
                {dateOrderError}
              </p>
            )}
          </>
        )}

        <div className={styles.actions}>
          <button type="submit" className={styles.primary} disabled={!canSave}>
            {submitLabel}
          </button>
          {extraActions}
        </div>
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
  )
}

export default BookForm

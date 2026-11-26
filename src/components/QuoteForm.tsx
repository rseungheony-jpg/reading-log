import { useId, useState } from 'react'
import type { FormEvent } from 'react'
import type { Quote } from '../types'
import button from './Button.module.css'
import styles from './QuoteForm.module.css'

/** 문장 최대 글자 수 (사용자와 합의한 값) */
const QUOTE_TEXT_MAX_LENGTH = 2_000
/** 메모 최대 글자 수 (사용자와 합의한 값) */
const QUOTE_MEMO_MAX_LENGTH = 500
/** 페이지 번호 최대 자릿수: 99999쪽까지 (실제 책 쪽수로 충분하다) */
const QUOTE_PAGE_MAX_DIGITS = 5

/** 저장 버튼을 누르면 넘겨주는 값 (빈 칸은 undefined) */
export interface QuoteFormValues {
  text: string
  page?: number
  memo?: string
}

interface QuoteFormProps {
  /** 수정할 문장. 없으면 빈 칸으로 시작한다 (추가) */
  initialQuote?: Quote
  onSubmit: (values: QuoteFormValues) => void
  onCancel: () => void
}

// 문장 입력 칸: 문장(필수) · 페이지 · 메모(선택) + 저장/취소. 문장 추가와 수정이 함께 쓴다 (PRD US-05)
function QuoteForm({ initialQuote, onSubmit, onCancel }: QuoteFormProps) {
  // 한 화면에 폼이 여러 번 나와도 칸 이름표(id)가 겹치지 않게 한다
  const id = useId()
  const [text, setText] = useState(initialQuote?.text ?? '')
  const [page, setPage] = useState(
    initialQuote?.page === undefined ? '' : String(initialQuote.page),
  )
  const [memo, setMemo] = useState(initialQuote?.memo ?? '')

  const trimmedText = text.trim()
  const textMissing = trimmedText === ''
  const pageError = page !== '' && Number(page) < 1 ? '페이지는 1 이상의 숫자로 입력해 주세요.' : ''
  const canSave = !textMissing && !pageError

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!canSave) return
    onSubmit({
      // 앞뒤 빈칸만 정리하고, 문장 안의 줄바꿈은 그대로 둔다
      text: trimmedText,
      page: page === '' ? undefined : Number(page),
      memo: memo.trim() || undefined,
    })
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.field}>
        <label htmlFor={`${id}-text`} className={styles.label}>
          문장 <span className={styles.required}>(필수)</span>
        </label>
        <textarea
          id={`${id}-text`}
          className={`${styles.input} ${styles.text}`}
          value={text}
          onChange={(e) => setText(e.target.value)}
          maxLength={QUOTE_TEXT_MAX_LENGTH}
          rows={3}
          required
          autoFocus
          aria-describedby={textMissing ? `${id}-text-hint` : undefined}
        />
        {textMissing && (
          <p id={`${id}-text-hint`} className={styles.hint}>
            문장을 입력해 주세요.
          </p>
        )}
      </div>

      <div className={styles.row}>
        <div className={`${styles.field} ${styles.pageField}`}>
          <label htmlFor={`${id}-page`} className={styles.label}>
            페이지
          </label>
          <input
            id={`${id}-page`}
            className={styles.input}
            value={page}
            // 숫자가 아닌 글자는 입력되지 않게 걸러 낸다
            onChange={(e) => setPage(e.target.value.replace(/\D/g, ''))}
            inputMode="numeric"
            maxLength={QUOTE_PAGE_MAX_DIGITS}
            aria-invalid={Boolean(pageError)}
            aria-describedby={pageError ? `${id}-page-error` : undefined}
          />
        </div>
        <div className={`${styles.field} ${styles.memoField}`}>
          <label htmlFor={`${id}-memo`} className={styles.label}>
            메모
          </label>
          <input
            id={`${id}-memo`}
            className={styles.input}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            maxLength={QUOTE_MEMO_MAX_LENGTH}
          />
        </div>
      </div>
      {pageError && (
        <p id={`${id}-page-error`} className={styles.error}>
          {pageError}
        </p>
      )}

      <div className={button.row}>
        <button type="submit" className={button.primary} disabled={!canSave}>
          저장
        </button>
        <button type="button" className={button.secondary} onClick={onCancel}>
          취소
        </button>
      </div>
    </form>
  )
}

export default QuoteForm

import { useState } from 'react'
import ConfirmDialog from './ConfirmDialog'
import QuoteForm from './QuoteForm'
import type { QuoteFormValues } from './QuoteForm'
import { useData } from '../store/dataContext'
import type { Quote } from '../types'
import { sortQuotesByPage } from '../utils/quotes'
import button from './Button.module.css'
import styles from './QuoteSection.module.css'

/** 지금 열려 있는 입력 칸: 없음 / 새 문장 추가 / 이 id의 문장 수정 */
type Editing = null | { mode: 'add' } | { mode: 'edit'; quoteId: string }

interface QuoteSectionProps {
  bookId: string
}

// 책 상세 화면의 "수집한 문장" 영역: 추가 · 페이지순 목록 · 수정 · 삭제 (PRD US-05)
// 입력 칸(추가 또는 수정)은 한 번에 하나만 열린다.
function QuoteSection({ bookId }: QuoteSectionProps) {
  const { data, addQuote, updateQuote, deleteQuote } = useData()
  const [editing, setEditing] = useState<Editing>(null)
  const [deleteTarget, setDeleteTarget] = useState<Quote | null>(null)

  const quotes = sortQuotesByPage(data.quotes.filter((quote) => quote.bookId === bookId))

  function handleAdd(values: QuoteFormValues) {
    addQuote({ bookId, ...values })
    setEditing(null)
  }

  function handleUpdate(quoteId: string, values: QuoteFormValues) {
    // 비운 칸(undefined)도 그대로 넘겨서 저장된 페이지·메모가 지워지게 한다
    updateQuote(quoteId, values)
    setEditing(null)
  }

  function handleDelete() {
    if (deleteTarget) deleteQuote(deleteTarget.id)
    setDeleteTarget(null)
  }

  return (
    <section className={styles.section} aria-labelledby="quotes-heading">
      <div className={styles.header}>
        <h2 id="quotes-heading" className={styles.title}>
          수집한 문장 <span className={styles.count}>({quotes.length})</span>
        </h2>
        {/* 입력 칸이 열려 있는 동안에는 다른 입력 칸을 여는 버튼을 숨겨서, 쓰던 내용이 사라지지 않게 한다 */}
        {editing === null && (
          <button
            type="button"
            className={button.primary}
            onClick={() => setEditing({ mode: 'add' })}
          >
            + 문장 추가
          </button>
        )}
      </div>

      {editing?.mode === 'add' && (
        <div className={styles.addForm}>
          <QuoteForm onSubmit={handleAdd} onCancel={() => setEditing(null)} />
        </div>
      )}

      {quotes.length === 0 && editing?.mode !== 'add' ? (
        <p className={styles.empty}>마음에 남은 문장을 페이지 번호와 함께 모아 보세요.</p>
      ) : (
        <ul className={styles.list}>
          {quotes.map((quote) =>
            editing?.mode === 'edit' && editing.quoteId === quote.id ? (
              <li key={quote.id}>
                <QuoteForm
                  initialQuote={quote}
                  onSubmit={(values) => handleUpdate(quote.id, values)}
                  onCancel={() => setEditing(null)}
                />
              </li>
            ) : (
              <li key={quote.id} className={styles.item}>
                <div className={styles.body}>
                  <p className={styles.page}>
                    {quote.page === undefined ? '페이지 없음' : `p.${quote.page}`}
                  </p>
                  <blockquote className={styles.text}>{quote.text}</blockquote>
                  {quote.memo && <p className={styles.memo}>{quote.memo}</p>}
                </div>
                <div className={`${button.row} ${styles.actions}`}>
                  {editing === null && (
                    <button
                      type="button"
                      className={button.secondary}
                      onClick={() => setEditing({ mode: 'edit', quoteId: quote.id })}
                    >
                      수정
                    </button>
                  )}
                  <button
                    type="button"
                    className={button.danger}
                    onClick={() => setDeleteTarget(quote)}
                  >
                    삭제
                  </button>
                </div>
              </li>
            ),
          )}
        </ul>
      )}

      <ConfirmDialog
        open={deleteTarget !== null}
        title="이 문장을 삭제할까요?"
        confirmLabel="삭제"
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      >
        {deleteTarget && <p className={styles.dialogQuote}>“{deleteTarget.text}”</p>}
        <p>삭제한 뒤에는 되돌릴 수 없어요.</p>
      </ConfirmDialog>
    </section>
  )
}

export default QuoteSection

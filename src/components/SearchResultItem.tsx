import { useId } from 'react'
import { Link } from 'react-router-dom'
import BookCover from './BookCover'
import StatusSelector from './StatusSelector'
import type { SearchResult } from '../api/googleBooks'
import type { Book, ReadingStatus } from '../types'
import button from './Button.module.css'
import styles from './SearchResultItem.module.css'

interface SearchResultItemProps {
  result: SearchResult
  /** 이미 책장에 있는 같은 책 (없으면 undefined) */
  sameBook?: Book
  /** 상태 고르는 칸이 펼쳐져 있는지 */
  expanded: boolean
  status: ReadingStatus
  onToggle: () => void
  onStatusChange: (status: ReadingStatus) => void
  onAdd: () => void
}

// 검색 결과 한 권: 표지 · 제목 · 저자 · 출판사 (PRD US-01)
// 누르면 아래에 상태 고르기 + "책장에 추가" 칸이 펼쳐진다. 이미 있는 책은 펼쳐지지 않고 표시만 한다.
function SearchResultItem({
  result,
  sameBook,
  expanded,
  status,
  onToggle,
  onStatusChange,
  onAdd,
}: SearchResultItemProps) {
  const panelId = useId()

  const summary = (
    <>
      <span className={styles.cover}>
        <BookCover title={result.title} coverUrl={result.coverUrl} width={56} />
      </span>
      <span className={styles.info}>
        <span className={styles.title}>{result.title}</span>
        <span className={styles.meta}>
          {result.authors.length > 0 ? result.authors.join(', ') : '저자 정보 없음'}
        </span>
        {result.publisher && <span className={styles.meta}>{result.publisher}</span>}
      </span>
    </>
  )

  if (sameBook) {
    return (
      <li className={`${styles.item} ${styles.registered}`}>
        <div className={styles.summary}>{summary}</div>
        <div className={styles.registeredRow}>
          <span className={styles.badge}>이미 등록된 책</span>
          <Link to={`/books/${sameBook.id}`} className={button.secondary}>
            내 책장에서 보기
          </Link>
        </div>
      </li>
    )
  }

  return (
    <li className={`${styles.item} ${expanded ? styles.expanded : ''}`}>
      <button
        type="button"
        className={`${styles.summary} ${styles.toggle}`}
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={expanded ? panelId : undefined}
      >
        {summary}
      </button>
      {expanded && (
        <div id={panelId} className={styles.panel}>
          <p className={styles.panelLabel}>어떤 상태로 추가할까요?</p>
          <StatusSelector value={status} onChange={onStatusChange} />
          <div className={button.row}>
            <button type="button" className={button.primary} onClick={onAdd}>
              책장에 추가
            </button>
            <button type="button" className={button.secondary} onClick={onToggle}>
              취소
            </button>
          </div>
        </div>
      )}
    </li>
  )
}

export default SearchResultItem

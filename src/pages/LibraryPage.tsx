import { Link, useSearchParams } from 'react-router-dom'
import BookCard from '../components/BookCard'
import { useData } from '../store/dataContext'
import { READING_STATUSES, STATUS_LABELS } from '../types'
import type { Book, ReadingStatus } from '../types'
import styles from './LibraryPage.module.css'

type Tab = 'all' | ReadingStatus

const TABS: { value: Tab; label: string }[] = [
  { value: 'all', label: '전체' },
  ...READING_STATUSES.map((status) => ({ value: status, label: STATUS_LABELS[status] })),
]

/** 고른 탭에 책이 없을 때 보여 줄 문구 */
const TAB_EMPTY_MESSAGES: Record<ReadingStatus, string> = {
  want: '읽고 싶은 책이 없어요.',
  reading: '읽는 중인 책이 없어요.',
  finished: '다 읽은 책이 없어요.',
}

/** 주소의 ?status= 값을 탭으로 바꾼다. 모르는 값이면 '전체' */
function toTab(value: string | null): Tab {
  return READING_STATUSES.find((status) => status === value) ?? 'all'
}

/** 최근에 추가한 책이 앞에 오도록 (PRD US-07 기본 정렬) */
function byNewest(a: Book, b: Book): number {
  return b.createdAt.localeCompare(a.createdAt)
}

// 내 책장: 상태 탭(권수 포함) + 책 카드 목록
// (검색·필터·정렬 바꾸기는 M11에서 추가)
function LibraryPage() {
  const { data } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = toTab(searchParams.get('status'))

  const books = data.books
  const countOf = (value: Tab) =>
    value === 'all' ? books.length : books.filter((book) => book.status === value).length

  const visibleBooks = books.filter((book) => tab === 'all' || book.status === tab).sort(byNewest)

  function selectTab(value: Tab) {
    // 탭을 주소에 남겨서 새로고침·뒤로 가기에도 유지되게 한다
    setSearchParams(value === 'all' ? {} : { status: value })
  }

  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.heading}>내 책장</h1>
        <Link to="/add" className={styles.addButton}>
          + 책 추가
        </Link>
      </div>

      {books.length === 0 ? (
        <section className={styles.empty}>
          <p className={styles.emptyTitle}>첫 책을 추가해 보세요</p>
          <p className={styles.emptyText}>읽고 싶은 책, 읽는 중인 책, 다 읽은 책을 모두 기록할 수 있어요.</p>
          <Link to="/add" className={styles.addButton}>
            + 책 추가
          </Link>
        </section>
      ) : (
        <>
          <div className={styles.tabs} role="tablist" aria-label="독서 상태">
            {TABS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={`${styles.tab} ${tab === value ? styles.activeTab : ''}`}
                onClick={() => selectTab(value)}
              >
                {label} <span className={styles.count}>{countOf(value)}</span>
              </button>
            ))}
          </div>

          {visibleBooks.length === 0 ? (
            <p className={styles.tabEmpty}>{tab === 'all' ? '' : TAB_EMPTY_MESSAGES[tab]}</p>
          ) : (
            <ul className={styles.grid} role="tabpanel">
              {visibleBooks.map((book) => (
                <li key={book.id}>
                  <BookCard book={book} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  )
}

export default LibraryPage

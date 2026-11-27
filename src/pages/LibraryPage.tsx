import { useState } from 'react'
import { Link, useLocation, useNavigationType, useSearchParams } from 'react-router-dom'
import BookCard from '../components/BookCard'
import { useData } from '../store/dataContext'
import { GENRES, READING_STATUSES, STATUS_LABELS } from '../types'
import type { ReadingStatus } from '../types'
import { LIBRARY_SORTS, filterBooks, sortBooks } from '../utils/library'
import type { LibrarySort } from '../utils/library'
import { cleanTag, collectTags, tagKey } from '../utils/tags'
import button from '../components/Button.module.css'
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

/** 검색·필터·정렬 조건이 담기는 주소 값 이름 (예: /library?q=한강&genre=소설&sort=rating) */
type FilterParam = 'q' | 'genre' | 'tag' | 'sort'

/** 주소의 ?status= 값을 탭으로 바꾼다. 모르는 값이면 '전체' */
function toTab(value: string | null): Tab {
  return READING_STATUSES.find((status) => status === value) ?? 'all'
}

/** 주소의 ?sort= 값을 정렬 방법으로 바꾼다. 모르는 값이면 기본(최근 추가순) */
function toSort(value: string | null): LibrarySort {
  return LIBRARY_SORTS.find((sort) => sort.value === value)?.value ?? 'recent'
}

// 내 책장: 검색창·장르/태그 필터·정렬 + 상태 탭(권수 포함) + 책 카드 목록 (PRD US-07)
// 모든 조건은 주소에 담아서, 책 상세에 갔다가 뒤로 와도·새로고침해도 그대로 남는다.
function LibraryPage() {
  const { data } = useData()
  const [searchParams, setSearchParams] = useSearchParams()
  const tab = toTab(searchParams.get('status'))
  const query = searchParams.get('q') ?? ''
  const genre = GENRES.find((item) => item === searchParams.get('genre'))
  // 주소의 태그는 앞뒤 빈칸·맨 앞 # 를 정리해서 쓴다 (?tag=%20 처럼 빈 값이면 거르지 않음)
  const tagParam = cleanTag(searchParams.get('tag') ?? '')
  const sort = toSort(searchParams.get('sort'))

  // 검색창 글자(text)는 주소의 검색어(query)와 따로 들고 있다.
  // - query: 실제로 책을 거르는 값 (주소에 있어서 새로고침·뒤로 가기에도 남는다)
  // - text: 검색창에 보이는 글자 (직접 친 글자 그대로)
  // syncedKey: 마지막으로 검색창을 주소에 맞춘 방문 기록. 기록이 바뀌었을 때 한 번만 맞추려고 둔다.
  // 주소는 글자를 친 뒤 조금 늦게 바뀌어서, 치는 동안 주소 값으로 검색창을 덮으면
  // 한글 조합이 끊긴다 ("한강" → "ㅎ하한ㄱ가강"). 그래서 검색창은 직접 친 글자를 그대로 두고,
  // 뒤로/앞으로 가기나 메뉴로 다시 들어오는 등 "다른 곳에서" 주소가 바뀔 때만 주소 값으로 맞춘다.
  // (검색창·고르는 칸이 바꾸는 주소는 모두 replace라서 여기서 걸러진다)
  const location = useLocation()
  const navigationType = useNavigationType()
  const [text, setText] = useState(query)
  const [syncedKey, setSyncedKey] = useState(location.key)
  if (syncedKey !== location.key) {
    setSyncedKey(location.key)
    if (navigationType !== 'REPLACE') setText(query)
  }

  const books = data.books
  const tagOptions = collectTags(books)
  // 태그 칸에 보일 값: 대소문자만 다른 같은 태그("SF"·"sf")가 목록에 있으면 목록의 모양을 쓴다.
  // (그래야 칸에 "전체 태그"로 보이면서 목록은 걸러진 채로 남는 일이 없다)
  const tag =
    tagParam === ''
      ? ''
      : (tagOptions.find((item) => tagKey(item) === tagKey(tagParam)) ?? tagParam)
  // 고른 태그가 이제 어느 책에도 없어도 목록에 남겨서, 무엇으로 걸렀는지 보이게 한다
  if (tag !== '' && !tagOptions.includes(tag)) tagOptions.unshift(tag)

  // 검색어·장르·태그로 거른 책 (탭 권수도 이 책들 기준)
  const filteredBooks = filterBooks(books, { query, genre, tag })
  const hasFilter = query.trim() !== '' || genre !== undefined || tag !== ''
  const countOf = (value: Tab) =>
    value === 'all'
      ? filteredBooks.length
      : filteredBooks.filter((book) => book.status === value).length
  const visibleBooks = sortBooks(
    filteredBooks.filter((book) => tab === 'all' || book.status === tab),
    sort,
  )

  function selectTab(value: Tab) {
    // 탭을 주소에 남겨서 새로고침·뒤로 가기에도 유지되게 한다 (검색·필터 조건은 그대로)
    const next = new URLSearchParams(searchParams)
    if (value === 'all') next.delete('status')
    else next.set('status', value)
    setSearchParams(next)
  }

  /** 검색·필터·정렬 조건 하나를 바꾼다. 빈 값(또는 기본값)이면 주소에서 뺀다 */
  function setFilter(name: FilterParam, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value === '' || (name === 'sort' && value === 'recent')) next.delete(name)
    else next.set(name, value)
    // 글자 하나 칠 때마다 방문 기록이 쌓이지 않게 지금 기록을 바꿔 끼운다
    setSearchParams(next, { replace: true })
  }

  function handleSearchChange(value: string) {
    setText(value)
    setFilter('q', value)
  }

  function resetFilters() {
    setText('')
    const next = new URLSearchParams(searchParams)
    next.delete('q')
    next.delete('genre')
    next.delete('tag')
    setSearchParams(next, { replace: true })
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
          <p className={styles.emptyText}>
            읽고 싶은 책, 읽는 중인 책, 다 읽은 책을 모두 기록할 수 있어요.
          </p>
          <Link to="/add" className={styles.addButton}>
            + 책 추가
          </Link>
        </section>
      ) : (
        <>
          <div className={styles.toolbar} role="search">
            <div className={styles.searchBox}>
              <input
                type="search"
                className={styles.search}
                value={text}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="제목·저자 검색"
                aria-label="제목·저자 검색"
                maxLength={100}
              />
              {text !== '' && (
                <button
                  type="button"
                  className={styles.clear}
                  onClick={() => handleSearchChange('')}
                  aria-label="검색어 지우기"
                >
                  ×
                </button>
              )}
            </div>
            <select
              className={styles.select}
              value={genre ?? ''}
              onChange={(e) => setFilter('genre', e.target.value)}
              aria-label="장르로 거르기"
            >
              <option value="">전체 장르</option>
              {GENRES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <select
              className={styles.select}
              value={tag}
              onChange={(e) => setFilter('tag', e.target.value)}
              aria-label="태그로 거르기"
            >
              <option value="">전체 태그</option>
              {tagOptions.map((item) => (
                <option key={item} value={item}>
                  #{item}
                </option>
              ))}
            </select>
            <select
              className={styles.select}
              value={sort}
              onChange={(e) => setFilter('sort', e.target.value)}
              aria-label="정렬"
            >
              {LIBRARY_SORTS.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </div>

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
            hasFilter ? (
              <div className={styles.noMatch}>
                <p className={styles.tabEmpty}>조건에 맞는 책이 없어요.</p>
                <button type="button" className={button.secondary} onClick={resetFilters}>
                  검색·필터 초기화
                </button>
              </div>
            ) : (
              <p className={styles.tabEmpty}>{tab === 'all' ? '' : TAB_EMPTY_MESSAGES[tab]}</p>
            )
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

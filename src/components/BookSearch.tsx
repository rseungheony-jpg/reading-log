import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import SearchResultItem from './SearchResultItem'
import { searchBooks } from '../api/googleBooks'
import type { SearchResult } from '../api/googleBooks'
import { useData } from '../store/dataContext'
import type { ReadingStatus } from '../types'
import { findSameBook } from '../utils/books'
import { todayString } from '../utils/date'
import { applyStatusChange } from '../utils/readingStatus'
import button from './Button.module.css'
import styles from './BookSearch.module.css'

/** 검색어 최소 글자 수 (PRD US-01) */
const MIN_QUERY_LENGTH = 2

/** 끝난 검색 하나의 결과. key로 "어느 검색의 결과인지" 구분한다 */
type SearchOutcome =
  { key: string; kind: 'done'; results: SearchResult[] } | { key: string; kind: 'error' }

/** 상태 고르는 칸이 펼쳐진 결과 */
interface Selection {
  googleBooksId: string
  status: ReadingStatus
}

interface BookSearchProps {
  /** "직접 입력하기"를 눌렀을 때. 지금 입력한 검색어를 넘긴다 */
  onManualInput: (query: string) => void
}

// 도서 검색: 검색창 + 결과 목록 + 결과 없음/오류 안내 (PRD US-01)
// 검색어는 주소(/add?q=...)에 남겨서, 책 상세에서 뒤로 가기로 돌아와도 같은 결과가 보이게 한다.
function BookSearch({ onManualInput }: BookSearchProps) {
  const { data, addBook } = useData()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const query = (searchParams.get('q') ?? '').trim()

  const [input, setInput] = useState(query)
  // "다시 시도"할 때마다 1씩 올려서 같은 검색어로 다시 검색하게 한다
  const [attempt, setAttempt] = useState(0)
  const [outcome, setOutcome] = useState<SearchOutcome | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)

  // 뒤로 가기 등으로 주소의 검색어가 바뀌면 검색창 글자도 그 검색어로 맞춘다
  const [shownQuery, setShownQuery] = useState(query)
  if (shownQuery !== query) {
    setShownQuery(query)
    setInput(query)
    setSelection(null)
  }

  const canSearch = query.length >= MIN_QUERY_LENGTH
  const searchKey = `${attempt}:${query}`
  // 지금 검색어의 결과가 아직 안 왔으면 검색 중
  const current = outcome?.key === searchKey ? outcome : null
  const loading = canSearch && current === null

  // 검색어(또는 다시 시도)가 바뀌면 Google Books에 검색을 보낸다.
  // 버튼을 눌렀을 때만 주소의 검색어가 바뀌므로, 글자를 칠 때마다 검색하지 않는다.
  useEffect(() => {
    if (query.length < MIN_QUERY_LENGTH) return
    const controller = new AbortController()
    searchBooks(query, controller.signal)
      .then((results) => setOutcome({ key: searchKey, kind: 'done', results }))
      .catch(() => {
        // 새 검색을 시작해서 취소한 경우는 오류가 아니다
        if (!controller.signal.aborted) setOutcome({ key: searchKey, kind: 'error' })
      })
    return () => controller.abort()
  }, [query, searchKey])

  const trimmedInput = input.trim()
  const inputTooShort = trimmedInput.length < MIN_QUERY_LENGTH
  // 결과 없음 또는 오류 안내 상자가 보이는지
  const showsNotice =
    current?.kind === 'error' || (current?.kind === 'done' && current.results.length === 0)

  // 어느 "직접 입력하기"를 눌러도 지금 검색창에 있는 글자를 제목 칸에 넣는다
  function openManualInput() {
    onManualInput(trimmedInput)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inputTooShort) return
    setSelection(null)
    if (trimmedInput === query) {
      // 같은 검색어로 다시 누르면 다시 검색한다 (오류 뒤에 다시 시도하는 경우 등)
      setAttempt((value) => value + 1)
    } else {
      // 검색어를 바꿀 때마다 방문 기록이 쌓이지 않도록 현재 기록을 바꿔 끼운다
      setSearchParams({ q: trimmedInput }, { replace: true })
    }
  }

  function handleAdd(result: SearchResult, status: ReadingStatus) {
    // 혹시 그사이 같은 책이 추가됐다면 새로 넣지 않고 그 책으로 간다
    const existing = findSameBook(data.books, result)
    if (existing) {
      navigate(`/books/${existing.id}`)
      return
    }
    const book = addBook({
      ...result,
      source: 'google',
      tags: [],
      // 읽는 중이면 시작일, 다 읽음이면 완독일을 오늘로 채운다 (상세 화면에서 상태를 바꿀 때와 같은 규칙)
      ...applyStatusChange({}, status, todayString()),
    })
    navigate(`/books/${book.id}`)
  }

  return (
    <div className={styles.search}>
      <form className={styles.form} onSubmit={handleSubmit} role="search">
        <label htmlFor="book-search" className={styles.label}>
          책 제목이나 저자로 검색
        </label>
        <div className={styles.inputRow}>
          <input
            id="book-search"
            className={styles.input}
            type="search"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="예: 소년이 온다"
            enterKeyHint="search"
            autoComplete="off"
            aria-describedby="book-search-hint"
          />
          <button type="submit" className={button.primary} disabled={inputTooShort}>
            검색
          </button>
        </div>
        <p id="book-search-hint" className={styles.hint}>
          {MIN_QUERY_LENGTH}글자 이상 입력해 주세요. 검색 버튼이나 Enter를 누르면 검색해요.
        </p>
      </form>

      {/* 검색 중·결과 수·결과 없음·오류를 화면 읽기 프로그램에도 알려 준다 */}
      <div aria-live="polite" className={styles.status}>
        {loading && <p className={styles.message}>검색 중…</p>}

        {current?.kind === 'done' && current.results.length > 0 && (
          <p className={styles.message}>
            ‘{query}’ 검색 결과 {current.results.length}권. 책을 눌러 책장에 추가하세요.
          </p>
        )}

        {current?.kind === 'done' && current.results.length === 0 && (
          <div className={styles.notice}>
            <p className={styles.message}>검색 결과가 없어요.</p>
            <button type="button" className={button.primary} onClick={openManualInput}>
              직접 입력하기
            </button>
          </div>
        )}

        {current?.kind === 'error' && (
          <div className={`${styles.notice} ${styles.error}`}>
            <p className={styles.message}>
              검색하지 못했어요. 인터넷 연결을 확인하거나 잠시 뒤 다시 시도해 주세요.
            </p>
            <div className={button.row}>
              <button
                type="button"
                className={button.secondary}
                onClick={() => setAttempt((value) => value + 1)}
              >
                다시 시도
              </button>
              <button type="button" className={button.primary} onClick={openManualInput}>
                직접 입력하기
              </button>
            </div>
          </div>
        )}
      </div>

      {current?.kind === 'done' && current.results.length > 0 && (
        <ul className={styles.results}>
          {current.results.map((result) => {
            const expanded = selection?.googleBooksId === result.googleBooksId
            return (
              <SearchResultItem
                key={result.googleBooksId}
                result={result}
                sameBook={findSameBook(data.books, result)}
                expanded={expanded}
                status={expanded ? selection.status : 'want'}
                onToggle={() =>
                  setSelection(
                    expanded ? null : { googleBooksId: result.googleBooksId, status: 'want' },
                  )
                }
                onStatusChange={(status) =>
                  setSelection({ googleBooksId: result.googleBooksId, status })
                }
                onAdd={() => handleAdd(result, expanded ? selection.status : 'want')}
              />
            )
          })}
        </ul>
      )}

      {/* 결과 없음·오류 안내 상자에 이미 "직접 입력하기"가 있으면 아래쪽 버튼은 숨긴다 */}
      {!showsNotice && (
        <div className={styles.manual}>
          <p className={styles.hint}>찾는 책이 없거나 정보가 틀리다면</p>
          <button type="button" className={button.secondary} onClick={openManualInput}>
            직접 입력하기
          </button>
        </div>
      )}
    </div>
  )
}

export default BookSearch

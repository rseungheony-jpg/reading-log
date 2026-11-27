import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import BookCover from '../components/BookCover'
import BookForm from '../components/BookForm'
import BookSearch from '../components/BookSearch'
import type { BookFormValues } from '../components/BookForm'
import { useData } from '../store/dataContext'
import type { Book } from '../types'
import button from '../components/Button.module.css'
import styles from './AddBookPage.module.css'

/** 직접 입력으로 저장한 책 + 저장한 그 순간의 화면 기록(location.key) */
interface SavedBook {
  book: Book
  locationKey: string
}

// 책 추가 화면: 도서 검색(기본)과 직접 입력 중 하나를 보여 준다 (PRD US-01, US-02)
// - 검색: /add?q=검색어  → 결과로 추가하면 바로 책 상세로 간다
// - 직접 입력: /add?q=검색어&mode=manual&title=제목  → 저장하면 완료 안내가 나온다
// 화면 종류를 주소에 남겨서, 휴대폰 뒤로 가기로 직접 입력 → 검색 화면으로 돌아올 수 있다.
function AddBookPage() {
  const { addBook } = useData()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const manual = searchParams.get('mode') === 'manual'
  const query = searchParams.get('q') ?? ''

  const [saved, setSaved] = useState<SavedBook | null>(null)
  // 저장한 뒤 다른 곳으로 이동했다 돌아오면(뒤로 가기 등) 완료 안내 대신 원래 화면을 보여 준다
  const savedBook = saved?.locationKey === location.key ? saved.book : null

  function openManualInput(title: string) {
    // 검색어(q)는 남겨 두어, 뒤로 가기·"검색으로 돌아가기"로 같은 검색 결과에 돌아오게 한다
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    params.set('mode', 'manual')
    if (title) params.set('title', title)
    setSearchParams(params)
  }

  function backToSearch() {
    // 검색 화면에서 넘어왔으면 뒤로 가기, 주소로 바로 열었으면 검색 화면으로 바꿔 끼운다
    if (location.key !== 'default') navigate(-1)
    else setSearchParams(query ? { q: query } : {}, { replace: true })
  }

  function handleSubmit(values: BookFormValues) {
    const book = addBook({
      title: values.title,
      authors: values.authors,
      publisher: values.publisher,
      pageCount: values.pageCount,
      coverUrl: values.coverUrl,
      source: 'manual',
      status: 'want',
      tags: [],
    })
    setSaved({ book, locationKey: location.key })
  }

  function handleAddAnother() {
    // 다음 책은 검색 화면에서 새로 시작한다
    setSaved(null)
    setSearchParams({}, { replace: true })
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
            {savedBook.authors.length > 0 && (
              <p className={styles.doneMeta}>{savedBook.authors.join(', ')}</p>
            )}
            <div className={`${button.row} ${styles.actions}`}>
              <Link to={`/books/${savedBook.id}`} className={button.primary}>
                상세 보기
              </Link>
              <button type="button" className={button.secondary} onClick={handleAddAnother}>
                하나 더 추가
              </button>
              <Link to="/library" className={button.secondary}>
                내 책장으로
              </Link>
            </div>
          </div>
        </section>
      </>
    )
  }

  if (manual) {
    return (
      <>
        <h1 className={styles.heading}>책 추가</h1>
        <p className={styles.lead}>책 정보를 직접 입력해 주세요. 제목만 꼭 필요해요.</p>
        <BookForm
          // 주소가 바뀌어 다시 들어오면 폼을 새로 만든다 (미리 넣을 제목도 다시 반영)
          key={location.key}
          initialTitle={searchParams.get('title') ?? ''}
          submitLabel="저장"
          onSubmit={handleSubmit}
          extraActions={
            <button type="button" className={button.secondary} onClick={backToSearch}>
              검색으로 돌아가기
            </button>
          }
        />
      </>
    )
  }

  return (
    <>
      <h1 className={styles.heading}>책 추가</h1>
      <p className={styles.lead}>검색해서 고르면 표지·저자·출판사·쪽수가 자동으로 채워져요.</p>
      <BookSearch onManualInput={openManualInput} />
    </>
  )
}

export default AddBookPage

import { useState } from 'react'
import { Link } from 'react-router-dom'
import BookCover from '../components/BookCover'
import BookForm from '../components/BookForm'
import type { BookFormValues } from '../components/BookForm'
import { useData } from '../store/dataContext'
import type { Book } from '../types'
import button from '../components/Button.module.css'
import styles from './AddBookPage.module.css'

// 책 추가 화면 (M3: 직접 입력만. 도서 검색은 M9에서 추가)
function AddBookPage() {
  const { addBook } = useData()
  const [savedBook, setSavedBook] = useState<Book | null>(null)
  // '하나 더 추가'를 누를 때마다 바꿔서 폼을 빈 칸으로 새로 만든다
  const [formKey, setFormKey] = useState(0)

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
    setSavedBook(book)
  }

  function handleAddAnother() {
    setSavedBook(null)
    setFormKey((key) => key + 1)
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

  return (
    <>
      <h1 className={styles.heading}>책 추가</h1>
      <p className={styles.lead}>책 정보를 직접 입력해 주세요. 제목만 꼭 필요해요.</p>
      <BookForm key={formKey} submitLabel="저장" onSubmit={handleSubmit} />
    </>
  )
}

export default AddBookPage

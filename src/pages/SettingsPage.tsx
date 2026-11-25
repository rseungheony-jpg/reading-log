import { useData } from '../store/dataContext'
import styles from './SettingsPage.module.css'

function SettingsPage() {
  return (
    <>
      <h1>설정</h1>
      {/* 개발 서버(npm run dev)에서만 보이는 임시 테스트 도구. M3에서 지운다. */}
      {import.meta.env.DEV && <DevStorageTest />}
    </>
  )
}

// M2 확인용: 테스트 책을 저장하고 새로고침해도 남아 있는지 본다
function DevStorageTest() {
  const { data, addBook, deleteBook, addQuote } = useData()

  function handleAdd() {
    const book = addBook({
      title: `테스트 책 ${data.books.length + 1}`,
      authors: ['테스트 저자'],
      source: 'manual',
      status: 'want',
      tags: [],
    })
    addQuote({ bookId: book.id, text: '테스트 문장' })
  }

  function handleClear() {
    data.books.forEach((book) => deleteBook(book.id))
  }

  return (
    <section className={styles.devBox} aria-label="개발용 저장소 테스트">
      <h2 className={styles.devTitle}>개발용 저장소 테스트</h2>
      <p className={styles.devCount}>
        저장된 책 <strong data-testid="book-count">{data.books.length}</strong>권 · 문장{' '}
        <strong data-testid="quote-count">{data.quotes.length}</strong>개
      </p>
      <ul className={styles.devList}>
        {data.books.map((book) => (
          <li key={book.id}>{book.title}</li>
        ))}
      </ul>
      <div className={styles.devActions}>
        <button type="button" onClick={handleAdd}>
          테스트 책 1권 추가
        </button>
        <button type="button" onClick={handleClear}>
          전체 비우기
        </button>
      </div>
    </section>
  )
}

export default SettingsPage

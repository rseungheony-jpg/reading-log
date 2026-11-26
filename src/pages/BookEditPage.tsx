import { useLocation, useNavigate, useParams } from 'react-router-dom'
import BookForm from '../components/BookForm'
import type { BookFormValues } from '../components/BookForm'
import BookNotFound from '../components/BookNotFound'
import { useData } from '../store/dataContext'
import button from '../components/Button.module.css'
import styles from './BookEditPage.module.css'

// 책 수정 화면: 기본 정보 + 장르·태그·날짜를 고친다
// (날짜 자동 입력은 M6, 태그 자동완성은 M10에서 추가)
function BookEditPage() {
  const { id } = useParams()
  const { data, updateBook } = useData()
  const navigate = useNavigate()
  const location = useLocation()

  const book = data.books.find((item) => item.id === id)
  if (!book) return <BookNotFound />

  const bookId = book.id
  const detailPath = `/books/${bookId}`

  // 저장·취소 뒤 상세 화면으로 돌아간다.
  // 앱 안에서 상세 → 수정으로 왔으면 한 칸 뒤로 가서 이동 기록에 상세 화면이 두 번 쌓이지 않게 하고,
  // 주소를 직접 열어 들어왔으면(key가 'default') 돌아갈 곳이 없으니 상세 화면으로 바꿔 끼운다.
  function backToDetail() {
    if (location.key !== 'default') navigate(-1)
    else navigate(detailPath, { replace: true })
  }

  function handleSubmit(values: BookFormValues) {
    // 비운 칸은 undefined로 넘겨서 저장된 값도 지워지게 한다
    updateBook(bookId, values)
    backToDetail()
  }

  return (
    <>
      <h1 className={styles.heading}>책 정보 수정</h1>
      <BookForm
        initialBook={book}
        showDetails
        submitLabel="저장"
        onSubmit={handleSubmit}
        extraActions={
          <button type="button" className={button.secondary} onClick={backToDetail}>
            취소
          </button>
        }
      />
    </>
  )
}

export default BookEditPage

import { Link } from 'react-router-dom'
import styles from './LibraryPage.module.css'

// 내 책장 (책 목록·상태 탭은 M4에서 만든다)
function LibraryPage() {
  return (
    <>
      <div className={styles.header}>
        <h1 className={styles.heading}>내 책장</h1>
        <Link to="/add" className={styles.addButton}>
          + 책 추가
        </Link>
      </div>
    </>
  )
}

export default LibraryPage

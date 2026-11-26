import { Link } from 'react-router-dom'
import button from './Button.module.css'
import styles from './BookNotFound.module.css'

// 지워졌거나 잘못된 주소의 책을 열었을 때 보여 주는 안내
function BookNotFound() {
  return (
    <section>
      <h1 className={styles.heading}>책을 찾을 수 없어요</h1>
      <p className={styles.text}>삭제되었거나 주소가 잘못되었을 수 있어요.</p>
      <Link to="/library" className={button.primary}>
        내 책장으로
      </Link>
    </section>
  )
}

export default BookNotFound

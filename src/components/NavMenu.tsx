import { NavLink } from 'react-router-dom'
import styles from './NavMenu.module.css'

const MENU_ITEMS = [
  { to: '/', label: '홈' },
  { to: '/library', label: '내 책장' },
  { to: '/stats', label: '통계' },
  { to: '/settings', label: '설정' },
] as const

// 768px 미만: 화면 아래 탭바 / 768px 이상: 왼쪽 사이드바 (모양은 CSS에서 결정)
function NavMenu() {
  return (
    <nav className={styles.nav} aria-label="주 메뉴">
      <p className={styles.title}>독서 기록장</p>
      <ul className={styles.list}>
        {MENU_ITEMS.map((item) => (
          <li key={item.to} className={styles.item}>
            <NavLink
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              {item.label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

export default NavMenu

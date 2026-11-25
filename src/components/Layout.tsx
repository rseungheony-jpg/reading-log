import { Outlet } from 'react-router-dom'
import NavMenu from './NavMenu'
import styles from './Layout.module.css'

// 모든 화면이 함께 쓰는 틀: 메뉴 + 화면별 내용(Outlet)
function Layout() {
  return (
    <div className={styles.layout}>
      <NavMenu />
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}

export default Layout

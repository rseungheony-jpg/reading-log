import { Link, Outlet } from 'react-router-dom'
import NavMenu from './NavMenu'
import { useData } from '../store/dataContext'
import styles from './Layout.module.css'

// 모든 화면이 함께 쓰는 틀: 메뉴 + 화면별 내용(Outlet)
function Layout() {
  const { loadStatus, saveFailed } = useData()

  return (
    <div className={styles.layout}>
      <NavMenu />
      <main className={styles.content}>
        {loadStatus === 'corrupt' && (
          <p className={styles.alert} role="alert">
            저장된 데이터를 읽을 수 없어요. 기존 기록을 지키기 위해 지금은 저장하지 않아요.
            백업 파일이 있다면{' '}
            <Link to="/settings" className={styles.alertLink}>
              설정
            </Link>
            에서 가져오기를 해 주세요.
          </p>
        )}
        {loadStatus === 'ok' && saveFailed && (
          <p className={styles.alert} role="alert">
            저장에 실패했어요. 브라우저 저장 공간이 부족하거나 저장이 막혀 있을 수 있어요.
          </p>
        )}
        <Outlet />
      </main>
    </div>
  )
}

export default Layout

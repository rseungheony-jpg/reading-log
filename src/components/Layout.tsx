import { Outlet } from 'react-router-dom'
import NavMenu from './NavMenu'
import UploadPrompt from './UploadPrompt'
import { useData } from '../store/dataContext'
import button from './Button.module.css'
import styles from './Layout.module.css'

/** 기록을 불러오는 중이거나 불러오지 못했을 때, 화면 내용 대신 보여 줄 안내 */
function LoadNotice() {
  const { loadStatus, reload } = useData()

  if (loadStatus === 'error') {
    return (
      <div className={styles.alert} role="alert">
        <p className={styles.alertText}>
          기록을 불러오지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.
        </p>
        <button type="button" className={button.secondary} onClick={reload}>
          다시 시도
        </button>
      </div>
    )
  }

  return (
    <p className={styles.loading} role="status">
      기록을 불러오는 중이에요…
    </p>
  )
}

// 모든 화면이 함께 쓰는 틀: 메뉴 + 화면별 내용(Outlet)
function Layout() {
  const { loadStatus, saveFailed, reload, dismissSaveError } = useData()

  return (
    <div className={styles.layout}>
      <NavMenu />
      <main className={styles.content}>
        {saveFailed && loadStatus === 'ok' && (
          <div className={styles.alert} role="alert">
            <p className={styles.alertText}>
              저장하지 못한 변경이 있어서, 화면을 마지막으로 저장된 내용으로 되돌렸어요. 인터넷
              연결을 확인하고 다시 해 주세요.
            </p>
            <div className={button.row}>
              <button type="button" className={button.secondary} onClick={dismissSaveError}>
                확인
              </button>
              <button type="button" className={button.secondary} onClick={reload}>
                다시 불러오기
              </button>
            </div>
          </div>
        )}
        {/* 다 불러오기 전에는 화면을 그리지 않는다 (빈 책장이나 "책을 찾을 수 없어요"가 잠깐 보이지 않게) */}
        {loadStatus === 'ok' ? (
          <>
            {/* 계정이 비어 있고 이 브라우저에 예전 기록이 있으면 올릴지 묻는다 (PRD US-16) */}
            <UploadPrompt />
            <Outlet />
          </>
        ) : (
          <LoadNotice />
        )}
      </main>
    </div>
  )
}

export default Layout

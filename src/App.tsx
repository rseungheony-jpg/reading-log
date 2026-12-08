import { Suspense, lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import RequireAuth from './components/RequireAuth'
import LoginPage from './pages/LoginPage'
import HomePage from './pages/HomePage'
import LibraryPage from './pages/LibraryPage'
import AddBookPage from './pages/AddBookPage'
import BookDetailPage from './pages/BookDetailPage'
import BookEditPage from './pages/BookEditPage'
import SettingsPage from './pages/SettingsPage'

/** 통계 화면 파일을 받지 못했을 때 (인터넷 끊김, 사이트가 새로 배포된 직후 등) */
function StatsLoadError() {
  return (
    <>
      <h1>통계</h1>
      <p role="alert">통계 화면을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.</p>
    </>
  )
}

// 통계 화면은 그래프 도구(Recharts)가 커서, 통계 화면에 들어갈 때만 따로 내려받는다.
// 그래야 홈·내 책장 같은 다른 화면이 처음에 빨리 열린다.
const StatsPage = lazy(() => import('./pages/StatsPage').catch(() => ({ default: StatsLoadError })))

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      {/* 아래 화면은 로그인해야 볼 수 있다 (PRD US-14) */}
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/add" element={<AddBookPage />} />
          <Route path="/books/:id" element={<BookDetailPage />} />
          <Route path="/books/:id/edit" element={<BookEditPage />} />
          <Route
            path="/stats"
            element={
              <Suspense fallback={<p>통계를 불러오는 중이에요…</p>}>
                <StatsPage />
              </Suspense>
            }
          />
          <Route path="/settings" element={<SettingsPage />} />
        </Route>
      </Route>
    </Routes>
  )
}

export default App

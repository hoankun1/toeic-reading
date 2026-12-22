import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { createBrowserRouter, Navigate, RouterProvider, useNavigate, useRouteError } from 'react-router'
import { AuthProvider } from './auth'
import Shell from './components/Shell'
import './index.css'
import Dashboard from './pages/Dashboard'
import ExamDetail from './pages/ExamDetail'
import Exams from './pages/Exams'
import Login from './pages/Login'
import Stats from './pages/Stats'
import Upload from './pages/Upload'
import { ToastProvider } from './toast'
import { Button, Empty, ErrorState, Icon, panel } from './ui'

function NotFound() {
  const navigate = useNavigate()
  return <section className={panel}><Empty icon="search" title="Không tìm thấy trang" text="Đường dẫn không tồn tại hoặc đã bị thay đổi." action={<Button onClick={() => navigate('/')}><Icon name="home" size={17} />Về Tổng quan</Button>} /></section>
}
function Crash() {
  const err = useRouteError()
  return <main className="grid min-h-screen place-items-center p-6"><section className={`${panel} w-full max-w-lg`}><ErrorState title="Đã xảy ra lỗi giao diện" text={err instanceof Error ? err.message : 'Vui lòng tải lại trang.'} retry={() => window.location.reload()} /></section></main>
}

const router = createBrowserRouter([
  { path: '/login', element: <Login />, errorElement: <Crash /> },
  {
    path: '/',
    element: <Shell />,
    errorElement: <Crash />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: 'exams', element: <Exams /> },
      { path: 'exams/:id/:tab?', element: <ExamDetail /> },
      { path: 'upload', element: <Upload /> },
      { path: 'stats', element: <Stats /> },
      { path: 'dashboard', element: <Navigate to="/" replace /> },
      { path: '*', element: <NotFound /> },
    ],
  },
])

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ToastProvider>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </ToastProvider>
  </StrictMode>,
)

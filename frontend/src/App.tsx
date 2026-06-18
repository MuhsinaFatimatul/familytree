import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import Layout from './components/layout/Layout'
import FamilyTree from './routes/FamilyTree'
import Functions from './routes/Functions'
import LuckyDraw from './routes/LuckyDraw'
import Gallery from './routes/Gallery'
import Announcements from './routes/Announcements'
import Members from './routes/Members'
import AdminLogin from './routes/AdminLogin'
import { useAuthStore } from './store/auth'

const queryClient = new QueryClient({
  defaultOptions: { queries: { refetchOnWindowFocus: false, retry: 1 } },
})

function AuthLoader({ children }: { children: React.ReactNode }) {
  const checkAuth = useAuthStore(s => s.checkAuth)
  useEffect(() => { checkAuth() }, [checkAuth])
  return <>{children}</>
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthLoader>
          <Routes>
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route element={<Layout />}>
              <Route index element={<FamilyTree />} />
              <Route path="functions" element={<Functions />} />
              <Route path="lucky-draw" element={<LuckyDraw />} />
              <Route path="gallery" element={<Gallery />} />
              <Route path="announcements" element={<Announcements />} />
              <Route path="members" element={<Members />} />
            </Route>
          </Routes>
        </AuthLoader>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

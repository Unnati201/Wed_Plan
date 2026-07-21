import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import { useState, useEffect } from 'react'
import { createClient } from '@supabase/supabase-js'
import Navbar from './components/Navbar.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Leads from './pages/Leads.jsx'
import LeadDetail from './pages/LeadDetail.jsx'
import Vendors from './pages/Vendors.jsx'
import Analytics from './pages/Analytics.jsx'
import Login from './pages/Login.jsx'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

function PrivateRoute({ children }) {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    // First check localStorage for a cached session (faster)
    const cached = localStorage.getItem('sb-session')
    if (cached) {
      try {
        const parsed = JSON.parse(cached)
        if (parsed?.access_token) {
          setSession(parsed)
          return
        }
      } catch {}
    }
    // Fallback to Supabase SDK check
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) {
        localStorage.setItem('sb-session', JSON.stringify(data.session))
        setSession(data.session)
      } else {
        setSession(null)
      }
    })
  }, [])

  if (session === undefined) return (
    <div className="flex items-center justify-center h-screen bg-gray-50">
      <div className="text-center">
        <div className="w-10 h-10 border-3 border-rose-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" style={{ borderWidth: 3 }} />
        <p className="text-sm text-gray-500">Loading WeddingAI…</p>
      </div>
    </div>
  )
  if (!session) return <Navigate to="/login" replace />
  return children
}

function Layout({ children }) {
  return (
    <div className="flex min-h-screen bg-gray-50">
      <Navbar />
      <main className="flex-1 lg:ml-60 min-h-screen pt-14 lg:pt-0">
        <div className="p-4 md:p-6 max-w-7xl mx-auto">{children}</div>
      </main>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster position="top-right" toastOptions={{ duration: 3000, style: { borderRadius: '10px', fontSize: '13px' } }} />
      <Routes>
        <Route path="/login" element={<Login supabase={supabase} />} />
        <Route path="/" element={<PrivateRoute><Layout><Dashboard /></Layout></PrivateRoute>} />
        <Route path="/leads" element={<PrivateRoute><Layout><Leads /></Layout></PrivateRoute>} />
        <Route path="/leads/:id" element={<PrivateRoute><Layout><LeadDetail /></Layout></PrivateRoute>} />
        <Route path="/vendors" element={<PrivateRoute><Layout><Vendors /></Layout></PrivateRoute>} />
        <Route path="/analytics" element={<PrivateRoute><Layout><Analytics /></Layout></PrivateRoute>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

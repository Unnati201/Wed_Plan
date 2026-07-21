import { NavLink, useNavigate } from 'react-router-dom'
import { useState } from 'react'
import {
  HomeIcon, UsersIcon, BuildingStorefrontIcon, ChartBarIcon,
  Bars3Icon, XMarkIcon, ArrowRightOnRectangleIcon,
} from '@heroicons/react/24/outline'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
)

const NAV = [
  { to: '/', label: 'Dashboard', icon: HomeIcon, emoji: '🏠' },
  { to: '/leads', label: 'Leads', icon: UsersIcon, emoji: '👥' },
  { to: '/vendors', label: 'Vendors', icon: BuildingStorefrontIcon, emoji: '🏪' },
  { to: '/analytics', label: 'Analytics', icon: ChartBarIcon, emoji: '📊' },
]

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()

  const logout = async () => {
    await supabase.auth.signOut().catch(() => {})
    localStorage.removeItem('sb-session')
    navigate('/login')
  }

  const NavItems = ({ onClick }) => (
    <nav className="flex-1 p-3 space-y-0.5">
      <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-widest px-3 py-1.5">Navigation</p>
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink key={to} to={to} end={to === '/'}
          onClick={onClick}
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
             ${isActive
               ? 'bg-gradient-to-r from-rose-500 to-rose-600 text-white shadow-md shadow-rose-200'
               : 'text-gray-600 hover:bg-rose-50 hover:text-rose-700'
             }`
          }>
          <Icon className="w-[18px] h-[18px] flex-shrink-0" />
          {label}
        </NavLink>
      ))}
    </nav>
  )

  const SidebarContent = ({ onClick }) => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="px-5 py-6 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-lg shadow-md">💍</div>
          <div>
            <p className="font-bold text-gray-900">WeddingAI</p>
            <p className="text-[11px] text-gray-400 mt-0.5">Coordinator Portal</p>
          </div>
        </div>
      </div>

      <NavItems onClick={onClick} />

      {/* Status + Logout */}
      <div className="p-3 border-t border-gray-100 space-y-2">
        {/* AI status */}
        <div className="mx-3 flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500" />
          </span>
          <span className="text-[11px] text-gray-500 font-medium">AI Agent Active</span>
        </div>
        {/* Coordinator */}
        <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-gray-50">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-rose-500 to-pink-600 flex items-center justify-center text-white text-[11px] font-bold flex-shrink-0">US</div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-gray-900 truncate">Unnati Singh</p>
            <p className="text-[10px] text-gray-400">Admin</p>
          </div>
          <button onClick={logout} title="Sign out"
            className="p-1 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
            <ArrowRightOnRectangleIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex flex-col w-60 h-screen bg-white border-r border-gray-200 fixed left-0 top-0 z-30">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-30 bg-white border-b border-gray-200 px-4 h-14 flex items-center justify-between shadow-sm">
        <div className="flex items-center gap-2">
          <span className="text-xl">💍</span>
          <span className="font-bold text-gray-900">WeddingAI</span>
        </div>
        <button onClick={() => setOpen(!open)} className="p-2 rounded-lg hover:bg-gray-100">
          {open ? <XMarkIcon className="w-5 h-5" /> : <Bars3Icon className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {open && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-64 h-full bg-white shadow-2xl" onClick={e => e.stopPropagation()}>
            <SidebarContent onClick={() => setOpen(false)} />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setOpen(false)} />
        </div>
      )}
    </>
  )
}

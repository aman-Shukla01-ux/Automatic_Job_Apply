import { Link, NavLink } from 'react-router-dom'
import { useAuth } from '../App'
import toast from 'react-hot-toast'

export default function Navbar() {
  const { user, logout } = useAuth()

  const handleLogout = () => {
    logout()
    toast.success('Logged out successfully')
  }

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">

        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center shrink-0">
            <span className="text-white text-sm font-bold">SJ</span>
          </div>
          <span className="font-semibold text-gray-900 hidden sm:block">
            Smart Job Apply
          </span>
        </Link>

        {/* Nav links — hidden on mobile (tabs in Dashboard handle it) */}
        <div className="hidden md:flex items-center gap-1">
          {[
            { to: '/',        label: 'Resume'    },
            { to: '/jobs',    label: 'Job Board' },
            { to: '/tracker', label: 'Tracker'   },
          ].map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              className={({ isActive }) =>
                `px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        {/* User info + logout */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex flex-col items-end">
            <span className="text-sm font-medium text-gray-800 leading-none">{user?.name}</span>
            <span className="text-xs text-gray-400 mt-0.5">{user?.email}</span>
          </div>

          {/* Avatar circle */}
          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center shrink-0">
            <span className="text-blue-700 text-sm font-semibold">
              {user?.name?.charAt(0).toUpperCase()}
            </span>
          </div>

          <button
            onClick={handleLogout}
            className="btn-secondary text-sm py-1.5 px-3"
          >
            Logout
          </button>
        </div>
      </div>
    </nav>
  )
}

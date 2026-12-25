import { Routes, Route, NavLink } from 'react-router-dom'
import ResumeEditor from '../components/ResumeEditor'
import JobBoard     from '../components/JobBoard'
import Tracker      from '../components/Tracker'
import { useAuth }  from '../App'

export default function Dashboard() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-semibold mb-1">
          Welcome, {user?.name?.split(' ')[0]}
        </h1>
        <p className="text-gray-500 text-sm mb-8">
          Manage your resume and track every job application
        </p>

        {/* Tab bar */}
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit mb-8">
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
                `px-5 py-2 rounded-md text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </div>

        <Routes>
          <Route index            element={<ResumeEditor />} />
          <Route path="jobs"      element={<JobBoard />}     />
          <Route path="tracker"   element={<Tracker />}      />
        </Routes>
      </div>
    </div>
  )
}

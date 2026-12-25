import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

const STATUSES  = ['Saved', 'Applied', 'In Review', 'Interview', 'Offered', 'Rejected']

const STATUS_STYLE = {
  'Saved':     'bg-gray-100     text-gray-600   border-gray-200',
  'Applied':   'bg-blue-50      text-blue-700   border-blue-100',
  'In Review': 'bg-yellow-50    text-yellow-700 border-yellow-100',
  'Interview': 'bg-purple-50    text-purple-700 border-purple-100',
  'Offered':   'bg-green-50     text-green-700  border-green-100',
  'Rejected':  'bg-red-50       text-red-600    border-red-100',
}

const STAT_CARDS = [
  { label: 'Total',      key: 'total',      color: 'text-gray-700'   },
  { label: 'Applied',    key: 'applied',    color: 'text-blue-600'   },
  { label: 'Interviews', key: 'interviews', color: 'text-purple-600' },
  { label: 'Offers',     key: 'offered',    color: 'text-green-600'  },
]

export default function Tracker() {
  const [apps,    setApps]    = useState([])
  const [stats,   setStats]   = useState({})
  const [filter,  setFilter]  = useState('')
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const params = filter ? { status: filter } : {}
      const [appsRes, statsRes] = await Promise.all([
        axios.get('/jobs/applications', { params }),
        axios.get('/jobs/stats'),
      ])
      setApps(appsRes.data.applications  || [])
      setStats(statsRes.data.stats || {})
    } catch {
      toast.error('Failed to load applications')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [filter]) // eslint-disable-line

  // ── Update status inline ─────────────────────────────────────────────────────
  const updateStatus = async (id, status) => {
    try {
      const { data } = await axios.put(`/jobs/applications/${id}`, { status })
      setApps(prev => prev.map(a => a._id === id ? data.application : a))
      toast.success('Status updated')
    } catch {
      toast.error('Could not update status')
    }
  }

  // ── Delete ───────────────────────────────────────────────────────────────────
  const deleteApp = async (id) => {
    if (!window.confirm('Delete this application permanently?')) return
    try {
      await axios.delete(`/jobs/applications/${id}`)
      setApps(prev => prev.filter(a => a._id !== id))
      toast.success('Application removed')
    } catch {
      toast.error('Delete failed')
    }
  }

  return (
    <div className="space-y-6">

      {/* ── Stats row ─────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {STAT_CARDS.map(({ label, key, color }) => (
          <div key={key} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs text-gray-500 mb-1">{label}</p>
            <p className={`text-3xl font-semibold ${color}`}>{stats[key] ?? 0}</p>
          </div>
        ))}
      </div>

      {/* ── Table card ────────────────────────────────────────────────────────── */}
      <div className="card">
        <div className="flex items-center justify-between mb-5 flex-wrap gap-3">
          <h2 className="text-lg font-semibold">All Applications</h2>

          <div className="flex items-center gap-3">
            <select
              className="input w-auto text-sm"
              value={filter}
              onChange={e => setFilter(e.target.value)}
            >
              <option value="">All statuses</option>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <button onClick={fetchData} className="btn-secondary text-sm py-1.5">
              Refresh
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="space-y-2">
            {[1, 2, 3].map(i => (
              <div key={i} className="animate-pulse h-14 bg-gray-50 rounded-lg border border-gray-100" />
            ))}
          </div>
        )}

        {/* Empty */}
        {!loading && apps.length === 0 && (
          <div className="text-center py-16 text-gray-400">
            <p className="text-5xl mb-4">📋</p>
            <p className="font-medium">No applications yet</p>
            <p className="text-sm mt-1">
              {filter
                ? `No applications with status "${filter}"`
                : 'Go to Job Board and start applying!'}
            </p>
          </div>
        )}

        {/* Application rows */}
        {!loading && apps.length > 0 && (
          <div className="space-y-2">
            {apps.map(app => (
              <div
                key={app._id}
                className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border border-gray-100 hover:bg-gray-50 transition-colors"
              >
                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium text-sm text-gray-900 truncate">
                      {app.jobTitle}
                    </p>
                    {app.appliedVia === 'Auto' && (
                      <span className="badge bg-purple-50 text-purple-600 border border-purple-100 text-xs">
                        Auto
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {app.company}
                    {app.source && <> · {app.source}</>}
                    {app.location && <> · {app.location}</>}
                  </p>
                  <p className="text-xs text-gray-400">
                    Saved {new Date(app.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                    {app.appliedAt && <> · Applied {new Date(app.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</>}
                  </p>
                </div>

                {/* Controls */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <span className={`badge border text-xs ${STATUS_STYLE[app.status] || ''}`}>
                    {app.status}
                  </span>

                  <select
                    className="text-xs border border-gray-200 rounded-md px-2 py-1.5 bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
                    value={app.status}
                    onChange={e => updateStatus(app._id, e.target.value)}
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>

                  <a
                    href={app.jobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-blue-600 hover:underline px-1"
                  >
                    View
                  </a>

                  <button
                    onClick={() => deleteApp(app._id)}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors px-1"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

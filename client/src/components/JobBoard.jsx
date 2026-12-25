import { useState } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

const SOURCE_BADGE = {
  LinkedIn: 'bg-blue-50 text-blue-700 border-blue-100',
  Indeed:   'bg-green-50 text-green-700 border-green-100',
  Naukri:   'bg-orange-50 text-orange-700 border-orange-100',
  Other:    'bg-gray-100 text-gray-600 border-gray-200',
}

export default function JobBoard() {
  const [form,     setForm]     = useState({ role: '', location: '' })
  const [jobs,     setJobs]     = useState([])
  const [loading,  setLoading]  = useState(false)
  const [applying, setApplying] = useState(null) // holds jobUrl of in-progress apply

  // ── Search ───────────────────────────────────────────────────────────────────
  const search = async () => {
    if (!form.role.trim()) {
      toast.error('Please enter a job role first')
      return
    }
    setLoading(true)
    setJobs([])
    try {
      const { data } = await axios.get('/jobs/search', {
        params: { role: form.role, location: form.location },
      })
      setJobs(data.jobs || [])
      if (!data.jobs?.length) toast('No results found — try broader keywords', { icon: 'ℹ️' })
      else toast.success(`${data.jobs.length} jobs found`)
    } catch {
      toast.error('Search failed — check your server is running')
    } finally {
      setLoading(false)
    }
  }

  // ── Auto-apply ───────────────────────────────────────────────────────────────
  const autoApply = async (job) => {
    setApplying(job.jobUrl)
    try {
      const { data } = await axios.post('/jobs/auto-apply', {
        jobUrl:   job.jobUrl,
        jobTitle: job.title,
        company:  job.company,
        source:   job.source,
      })
      if (data.success) toast.success(`Applied to ${job.title} at ${job.company}!`)
      else toast('Saved to tracker — manual review needed', { icon: '⚠️' })
    } catch {
      toast.error('Auto-apply failed')
    } finally {
      setApplying(null)
    }
  }

  // ── Save to tracker ───────────────────────────────────────────────────────────
  const saveJob = async (job) => {
    try {
      await axios.post('/jobs/applications', {
        jobTitle: job.title,
        company:  job.company,
        location: job.location,
        jobUrl:   job.jobUrl,
        source:   job.source,
        status:   'Saved',
      })
      toast.success('Saved to tracker')
    } catch {
      toast.error('Could not save — already in tracker?')
    }
  }

  return (
    <div className="space-y-6">

      {/* ── Search card ────────────────────────────────────────────────────────── */}
      <div className="card">
        <h2 className="text-lg font-semibold mb-1">Job Search</h2>
        <p className="text-sm text-gray-400 mb-4">
          Pulls live listings from Naukri, Indeed, and LinkedIn simultaneously
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="flex-1">
            <label className="label">Job role</label>
            <input
              className="input"
              placeholder="Web Developer, Software Engineer…"
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && search()}
            />
          </div>
          <div className="flex-1">
            <label className="label">Location (optional)</label>
            <input
              className="input"
              placeholder="Raipur, Bangalore, Remote…"
              value={form.location}
              onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
              onKeyDown={e => e.key === 'Enter' && search()}
            />
          </div>
          <div className="flex items-end">
            <button
              onClick={search}
              disabled={loading}
              className="btn-primary w-full sm:w-auto whitespace-nowrap"
            >
              {loading ? 'Searching…' : 'Search Jobs'}
            </button>
          </div>
        </div>
      </div>

      {/* ── Loading skeleton ──────────────────────────────────────────────────── */}
      {loading && (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="card animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/4 mb-1" />
              <div className="h-3 bg-gray-100 rounded w-1/5" />
            </div>
          ))}
        </div>
      )}

      {/* ── Results ───────────────────────────────────────────────────────────── */}
      {!loading && jobs.length > 0 && (
        <div>
          <p className="text-sm text-gray-500 mb-3">
            Showing {jobs.length} result{jobs.length !== 1 ? 's' : ''} for
            &nbsp;<strong>{form.role}</strong>
            {form.location && <> in <strong>{form.location}</strong></>}
          </p>

          <div className="space-y-3">
            {jobs.map((job, i) => (
              <div
                key={i}
                className="card flex flex-col sm:flex-row sm:items-center gap-4 hover:border-blue-200 transition-colors"
              >
                {/* Job info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 mb-1 flex-wrap">
                    <h3 className="font-medium text-gray-900 leading-snug">{job.title}</h3>
                    <span className={`badge border shrink-0 ${SOURCE_BADGE[job.source] || SOURCE_BADGE.Other}`}>
                      {job.source}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">{job.company}</p>
                  {job.location && (
                    <p className="text-xs text-gray-400 mt-0.5">{job.location}</p>
                  )}
                </div>

                {/* Actions */}
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => saveJob(job)}
                    className="btn-secondary text-sm py-1.5 px-3"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => autoApply(job)}
                    disabled={applying === job.jobUrl}
                    className="btn-primary text-sm py-1.5 px-3 min-w-[90px]"
                  >
                    {applying === job.jobUrl ? 'Applying…' : 'Auto Apply'}
                  </button>
                  <a
                    href={job.jobUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary text-sm py-1.5 px-3"
                  >
                    View
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Empty state ───────────────────────────────────────────────────────── */}
      {!loading && jobs.length === 0 && (
        <div className="card text-center py-16 text-gray-400">
          <p className="text-5xl mb-4">🔍</p>
          <p className="font-medium">No jobs to display yet</p>
          <p className="text-sm mt-1">Enter a role above and hit Search Jobs to get started</p>
        </div>
      )}
    </div>
  )
}

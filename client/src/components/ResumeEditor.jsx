import { useState, useEffect } from 'react'
import axios from 'axios'
import toast from 'react-hot-toast'

const EMPTY_RESUME = {
  name: '', email: '', phone: '', location: '', linkedin: '', github: '',
  summary: '',
  skills: {
    frontend:   [],
    backend:    [],
    database:   [],
    tools:      [],
    softSkills: [],
  },
  projects: [
    { title: '', description: '', techStack: [], link: '' },
  ],
  education: [
    { institution: '', degree: '', field: '', startYear: '', endYear: '', grade: '' },
  ],
  certifications: [],
}

const PERSONAL_FIELDS = [
  { name: 'name',     label: 'Full name',       placeholder: 'Sanjeev Mishra' },
  { name: 'email',    label: 'Email address',   placeholder: 'sanjeev@email.com' },
  { name: 'phone',    label: 'Phone number',    placeholder: '+91 98765 43210' },
  { name: 'location', label: 'Location',        placeholder: 'Raipur, Chhattisgarh' },
  { name: 'linkedin', label: 'LinkedIn URL',    placeholder: 'linkedin.com/in/sanjeev' },
  { name: 'github',   label: 'GitHub URL',      placeholder: 'github.com/sanjeev' },
]

const SKILL_CATS = [
  { key: 'frontend',   label: 'Frontend',    hint: 'HTML, CSS, JavaScript, React' },
  { key: 'backend',    label: 'Backend',     hint: 'Node.js, PHP, C++, Express' },
  { key: 'database',   label: 'Database',    hint: 'MongoDB, MySQL, PostgreSQL' },
  { key: 'tools',      label: 'Tools',       hint: 'Git, GitHub, VS Code, Docker' },
  { key: 'softSkills', label: 'Soft skills', hint: 'Leadership, Communication' },
]

export default function ResumeEditor() {
  const [resume,  setResume]  = useState(EMPTY_RESUME)
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(false)
  const [tab,     setTab]     = useState('personal')

  // ── Fetch resume on mount ────────────────────────────────────────────────────
  useEffect(() => {
    axios.get('/resume')
      .then(({ data }) => {
        // Deep-merge so missing nested keys fall back to EMPTY_RESUME defaults
        setResume({
          ...EMPTY_RESUME,
          ...data.resume,
          skills: { ...EMPTY_RESUME.skills, ...(data.resume.skills || {}) },
        })
      })
      .catch(() => toast.error('Could not load your resume'))
      .finally(() => setLoading(false))
  }, [])

  // ── Helpers ──────────────────────────────────────────────────────────────────
  const updateField = (field, value) =>
    setResume(r => ({ ...r, [field]: value }))

  const updateSkillCat = (cat, raw) =>
    setResume(r => ({
      ...r,
      skills: {
        ...r.skills,
        [cat]: raw.split(',').map(s => s.trim()).filter(Boolean),
      },
    }))

  const updateProject = (i, field, value) =>
    setResume(r => {
      const projects = [...r.projects]
      projects[i] = { ...projects[i], [field]: value }
      return { ...r, projects }
    })

  const updateEducation = (i, field, value) =>
    setResume(r => {
      const education = [...r.education]
      education[i] = { ...education[i], [field]: value }
      return { ...r, education }
    })

  const addProject = () =>
    setResume(r => ({
      ...r,
      projects: [...r.projects, { title: '', description: '', techStack: [], link: '' }],
    }))

  const removeProject = (i) =>
    setResume(r => ({ ...r, projects: r.projects.filter((_, j) => j !== i) }))

  const addEducation = () =>
    setResume(r => ({
      ...r,
      education: [...r.education, { institution: '', degree: '', field: '', startYear: '', endYear: '', grade: '' }],
    }))

  const removeEducation = (i) =>
    setResume(r => ({ ...r, education: r.education.filter((_, j) => j !== i) }))

  // ── Save ─────────────────────────────────────────────────────────────────────
  const save = async () => {
    setSaving(true)
    try {
      await axios.put('/resume', resume)
      toast.success('Resume saved!')
    } catch {
      toast.error('Failed to save resume')
    } finally {
      setSaving(false)
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="card text-center py-16">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-gray-400 mt-4 text-sm">Loading your resume…</p>
      </div>
    )
  }

  const TABS = ['personal', 'skills', 'projects', 'education']

  return (
    <div className="card">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-lg font-semibold">Resume Editor</h2>
          <p className="text-sm text-gray-400">Changes are saved per section — click Save when ready</p>
        </div>
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? 'Saving…' : 'Save Resume'}
        </button>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-1 bg-gray-100 rounded-lg p-1 w-fit mb-6 flex-wrap">
        {TABS.map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-md text-sm capitalize font-medium transition-all ${
              tab === t
                ? 'bg-white shadow-sm text-gray-900'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* ── Personal Info ──────────────────────────────────────────────────────── */}
      {tab === 'personal' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PERSONAL_FIELDS.map(({ name, label, placeholder }) => (
            <div key={name}>
              <label className="label">{label}</label>
              <input
                className="input"
                placeholder={placeholder}
                value={resume[name] || ''}
                onChange={e => updateField(name, e.target.value)}
              />
            </div>
          ))}
          <div className="sm:col-span-2">
            <label className="label">Professional summary</label>
            <textarea
              className="input resize-none h-28"
              placeholder="Results-driven B.Tech CSE graduate with experience in…"
              value={resume.summary || ''}
              onChange={e => updateField('summary', e.target.value)}
            />
          </div>
        </div>
      )}

      {/* ── Skills ────────────────────────────────────────────────────────────── */}
      {tab === 'skills' && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Enter skills separated by commas.</p>
          {SKILL_CATS.map(({ key, label, hint }) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input
                className="input"
                placeholder={hint}
                value={(resume.skills[key] || []).join(', ')}
                onChange={e => updateSkillCat(key, e.target.value)}
              />
              {(resume.skills[key] || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {resume.skills[key].map(skill => (
                    <span key={skill}
                      className="px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full border border-blue-100">
                      {skill}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* ── Projects ──────────────────────────────────────────────────────────── */}
      {tab === 'projects' && (
        <div className="space-y-5">
          {resume.projects.map((proj, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-medium text-gray-700">Project {i + 1}</h4>
                {resume.projects.length > 1 && (
                  <button
                    onClick={() => removeProject(i)}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="label">Project title</label>
                  <input className="input" placeholder="Vehicle Number Plate Detection"
                    value={proj.title}
                    onChange={e => updateProject(i, 'title', e.target.value)} />
                </div>
                <div>
                  <label className="label">Live / GitHub link</label>
                  <input className="input" placeholder="https://github.com/…"
                    value={proj.link}
                    onChange={e => updateProject(i, 'link', e.target.value)} />
                </div>
              </div>

              <div>
                <label className="label">Description</label>
                <textarea className="input resize-none h-20"
                  placeholder="Describe what the project does, tech used, and impact…"
                  value={proj.description}
                  onChange={e => updateProject(i, 'description', e.target.value)} />
              </div>

              <div>
                <label className="label">Tech stack (comma-separated)</label>
                <input className="input" placeholder="Python, OpenCV, Flask, React"
                  value={(proj.techStack || []).join(', ')}
                  onChange={e =>
                    updateProject(i, 'techStack',
                      e.target.value.split(',').map(s => s.trim()).filter(Boolean))
                  } />
              </div>
            </div>
          ))}

          <button onClick={addProject} className="btn-secondary text-sm">
            + Add project
          </button>
        </div>
      )}

      {/* ── Education ─────────────────────────────────────────────────────────── */}
      {tab === 'education' && (
        <div className="space-y-5">
          {resume.education.map((ed, i) => (
            <div key={i} className="border border-gray-200 rounded-xl p-4 space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-sm font-medium text-gray-700">Education {i + 1}</h4>
                {resume.education.length > 1 && (
                  <button
                    onClick={() => removeEducation(i)}
                    className="text-xs text-red-400 hover:text-red-600 transition-colors"
                  >
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="label">Institution</label>
                  <input className="input" placeholder="SSIPMT Raipur"
                    value={ed.institution}
                    onChange={e => updateEducation(i, 'institution', e.target.value)} />
                </div>
                <div>
                  <label className="label">Degree</label>
                  <input className="input" placeholder="B.Tech"
                    value={ed.degree}
                    onChange={e => updateEducation(i, 'degree', e.target.value)} />
                </div>
                <div>
                  <label className="label">Field of study</label>
                  <input className="input" placeholder="Computer Science & Engineering"
                    value={ed.field}
                    onChange={e => updateEducation(i, 'field', e.target.value)} />
                </div>
                <div>
                  <label className="label">Start year</label>
                  <input className="input" placeholder="2021"
                    value={ed.startYear}
                    onChange={e => updateEducation(i, 'startYear', e.target.value)} />
                </div>
                <div>
                  <label className="label">End year</label>
                  <input className="input" placeholder="2025"
                    value={ed.endYear}
                    onChange={e => updateEducation(i, 'endYear', e.target.value)} />
                </div>
                <div>
                  <label className="label">Grade / CGPA</label>
                  <input className="input" placeholder="8.2 CGPA"
                    value={ed.grade}
                    onChange={e => updateEducation(i, 'grade', e.target.value)} />
                </div>
              </div>
            </div>
          ))}

          <button onClick={addEducation} className="btn-secondary text-sm">
            + Add education
          </button>
        </div>
      )}
    </div>
  )
}

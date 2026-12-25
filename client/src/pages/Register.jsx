import { useState } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'
import toast from 'react-hot-toast'
import { useAuth } from '../App'

export default function Register() {
  const { login } = useAuth()
  const [form,    setForm]    = useState({ name: '', email: '', password: '', confirm: '' })
  const [loading, setLoading] = useState(false)
  const [errors,  setErrors]  = useState({})

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const validate = () => {
    const e = {}
    if (!form.name.trim())         e.name     = 'Name is required'
    if (!form.email)               e.email    = 'Email is required'
    if (form.password.length < 6)  e.password = 'Min 6 characters'
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const { data } = await axios.post('/auth/register', {
        name: form.name, email: form.email, password: form.password,
      })
      login(data.token, data.user)
      toast.success('Account created! Welcome aboard.')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-blue-600 rounded-xl mb-4">
            <span className="text-white text-xl font-bold">SJ</span>
          </div>
          <h1 className="text-2xl font-semibold">Create account</h1>
          <p className="text-sm text-gray-500 mt-1">Smart Job Apply — free forever</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          {[
            { label: 'Full name',        name: 'name',     type: 'text',     placeholder: 'Sanjeev Mishra' },
            { label: 'Email address',    name: 'email',    type: 'email',    placeholder: 'you@example.com' },
            { label: 'Password',         name: 'password', type: 'password', placeholder: 'Min 6 characters' },
            { label: 'Confirm password', name: 'confirm',  type: 'password', placeholder: 'Repeat password' },
          ].map(({ label, name, type, placeholder }) => (
            <div key={name}>
              <label className="label">{label}</label>
              <input
                name={name}
                type={type}
                placeholder={placeholder}
                value={form[name]}
                onChange={handleChange}
                className={`input ${errors[name] ? 'border-red-400' : ''}`}
              />
              {errors[name] && <p className="text-red-500 text-xs mt-1">{errors[name]}</p>}
            </div>
          ))}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="text-center text-sm text-gray-500 mt-4">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:underline font-medium">Sign in</Link>
        </p>
      </div>
    </div>
  )
}

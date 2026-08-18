import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import GoogleSignInButton from '../components/GoogleSignInButton'

export default function Signup() {
  const { signUp, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { data, error } = await signUp(form)
    console.log('signup', { data, error })
    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    if (data?.token) {
      console.log('signup success', data)
      navigate('/find')
    } 
    // else {
    //   setNotice('Account created. Check your email to confirm, then sign in.')
    // }
  }

  const handleGoogleSuccess = async (idToken) => {
    setError('')
    setGoogleLoading(true)
    const { error } = await signInWithGoogle(idToken)
    setGoogleLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate('/find')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Create your account</h1>
        <p className="auth-sub">One account works as both rider and driver &mdash; register a car anytime to start offering rides.</p>

        {error && <div className="form-error">{error}</div>}
        {notice && <div className="form-notice">{notice}</div>}
        {googleLoading && <p className="muted" style={{ margin: 0 }}>Signing in with Google…</p>}

        <GoogleSignInButton onSuccess={handleGoogleSuccess} onError={(e) => setError(e.message)} text="signup_with" />

        <div className="auth-divider"><span>or</span></div>

        <label>
          Full name
          <input
            required
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
          />
        </label>

        <label>
          Email
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>

        <label>
          Password
          <input
            type="password"
            required
            minLength={6}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </form>
    </div>
  )
}

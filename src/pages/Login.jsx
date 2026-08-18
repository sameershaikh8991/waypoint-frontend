import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import GoogleSignInButton from '../components/GoogleSignInButton'

export default function Login() {
  const { signIn, signInWithGoogle } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await signIn(form)
    setLoading(false)
    if (error) {
      setError(error.message)
      return
    }
    navigate(location.state?.from || '/find')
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
    navigate(location.state?.from || '/find')
  }

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <h1>Welcome back</h1>
        <p className="auth-sub">Sign in to find or offer a ride.</p>

        {location.state?.resetSuccess && (
          <p className="form-notice">Your password was reset — sign in with your new password.</p>
        )}
        {error && <div className="form-error">{error}</div>}
        {googleLoading && <p className="muted" style={{ margin: 0 }}>Signing in with Google…</p>}

        <GoogleSignInButton onSuccess={handleGoogleSuccess} onError={(e) => setError(e.message)} />

        <div className="auth-divider"><span>or</span></div>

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
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>

        {/* <p className="auth-switch" style={{ textAlign: 'right', margin: '-0.4rem 0 0' }}>
          <Link to="/forgot-password">Forgot password?</Link>
        </p> */}

        <button className="btn btn-primary btn-block" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>

        <p className="auth-switch">
          New here? <Link to="/signup">Create an account</Link>
        </p>
      </form>
    </div>
  )
}

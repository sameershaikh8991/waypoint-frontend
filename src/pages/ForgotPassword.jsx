import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../lib/apiClient'

export default function ForgotPassword() {
  const navigate = useNavigate()

  // step 1: request a code. step 2: enter the code + new password.
  const [step, setStep] = useState('request')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)

  const requestCode = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await api.forgotPassword(email.trim())
      // Deliberately the same message whether or not the email is
      // registered — the backend never reveals that either.
      setInfo("If that email has an account, we've sent a 6-digit code to it.")
      setStep('reset')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const resendCode = async () => {
    setError('')
    setInfo('')
    setLoading(true)
    try {
      await api.forgotPassword(email.trim())
      setInfo('Code resent — check your email.')
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const submitReset = async (e) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (newPassword.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords don't match.")
      return
    }

    setLoading(true)
    try {
      await api.resetPassword(email.trim(), code.trim(), newPassword)
      navigate('/login', { state: { resetSuccess: true } })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {step === 'request' ? (
        <form className="auth-card" onSubmit={requestCode}>
          <h1>Forgot password</h1>
          <p className="auth-sub">Enter your account email and we'll send you a 6-digit reset code.</p>

          {error && <div className="form-error">{error}</div>}

          <label>
            Email
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Sending…' : 'Send reset code'}
          </button>

          <p className="auth-switch">
            <Link to="/login">&larr; Back to sign in</Link>
          </p>
        </form>
      ) : (
        <form className="auth-card" onSubmit={submitReset}>
          <h1>Enter your code</h1>
          <p className="auth-sub">
            We sent a 6-digit code to <strong>{email}</strong>. It expires in 10 minutes.
          </p>

          {error && <div className="form-error">{error}</div>}
          {info && <p className="muted" style={{ margin: 0 }}>{info}</p>}

          <label>
            6-digit code
            <input
              type="text"
              inputMode="numeric"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            />
          </label>

          <label>
            New password
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </label>

          <label>
            Confirm new password
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </label>

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? 'Resetting…' : 'Reset password'}
          </button>

          <p className="auth-switch">
            Didn't get a code?{' '}
            <button type="button" className="link-button" onClick={resendCode} disabled={loading}>
              Resend
            </button>
          </p>
          <p className="auth-switch">
            <Link to="/login">&larr; Back to sign in</Link>
          </p>
        </form>
      )}
    </div>
  )
}

import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const rowIcon = {
  cars: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M4 16h16M4 16a2 2 0 0 1-2-2v-1.2a1 1 0 0 1 .06-.34l1.7-4.66A2 2 0 0 1 5.65 6.4h12.7a2 2 0 0 1 1.9 1.4l1.7 4.66a1 1 0 0 1 .05.34V14a2 2 0 0 1-2 2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  bell: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M6 10a6 6 0 1 1 12 0c0 3.2 1 4.6 1.6 5.4.3.4 0 1-.5 1H4.9c-.5 0-.8-.6-.5-1C5 14.6 6 13.2 6 10Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  rides: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M12 21s-7-5.2-9.3-9A5.4 5.4 0 0 1 12 6a5.4 5.4 0 0 1 9.3 6c-2.3 3.8-9.3 9-9.3 9Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  logout: (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none">
      <path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3M15 16l4-4-4-4M19 12H9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export default function Account() {
  const { session, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = async () => {
    await signOut()
    navigate('/login')
  }

  if (!session) {
    return (
      <div className="page account-page">
        <div className="account-guest-card">
          <span className="account-guest-mark">
            <span className="dot dot-a" />
            <span className="line" />
            <span className="dot dot-b" />
          </span>
          <h1>You're browsing as a guest</h1>
          <p className="muted">Sign in to find rides, offer rides, and manage your bookings.</p>
          <Link to="/login" className="btn btn-primary btn-block">Sign in</Link>
          <Link to="/signup" className="btn btn-secondary btn-block">Create account</Link>
        </div>

        <div className="settings-list">
          <a className="settings-row" href="mailto:support@waypoint.app">
            <span className="settings-row-icon">✉️</span>
            <span className="settings-row-text">Contact support</span>
            <span className="settings-row-chevron">›</span>
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="page account-page">
      <div className="account-profile-card">
        <div className="account-avatar-lg">{(profile?.fullName || 'W').trim().charAt(0).toUpperCase()}</div>
        <div>
          <h1 className="account-name">{profile?.fullName || 'Your account'}</h1>
          <p className="muted account-email">{profile?.email}</p>
        </div>
      </div>

      <div className="settings-list">
        <Link to="/cars" className="settings-row">
          <span className="settings-row-icon">{rowIcon.cars}</span>
          <span className="settings-row-text">My cars</span>
          <span className="settings-row-chevron">›</span>
        </Link>
        <Link to="/my-rides" className="settings-row">
          <span className="settings-row-icon">{rowIcon.rides}</span>
          <span className="settings-row-text">My rides</span>
          <span className="settings-row-chevron">›</span>
        </Link>
        <Link to="/notifications" className="settings-row">
          <span className="settings-row-icon">{rowIcon.bell}</span>
          <span className="settings-row-text">Notifications</span>
          <span className="settings-row-chevron">›</span>
        </Link>
      </div>

      <div className="settings-list">
        <button className="settings-row settings-row-danger" onClick={handleSignOut}>
          <span className="settings-row-icon">{rowIcon.logout}</span>
          <span className="settings-row-text">Sign out</span>
        </button>
      </div>
    </div>
  )
}

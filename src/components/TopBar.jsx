import { Link, useLocation } from 'react-router-dom'
import { Bell } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const TITLES = {
  '/': null, // home renders its own greeting, no duplicate title
  '/find': 'Find a ride',
  '/post': 'Offer a ride',
  '/my-rides': 'My rides',
  '/cars': 'My cars',
  '/account': 'Account',
  '/notifications': 'Notifications',
  '/login': 'Sign in',
  '/signup': 'Create account'
}

export default function TopBar({ unread = 0 }) {
  const { session, profile } = useAuth()
  const location = useLocation()
  const title = TITLES[location.pathname] ?? null
  const initial = (profile?.fullName || 'W').trim().charAt(0).toUpperCase()

  return (
    <header className="top-bar">
      <div className="top-bar-inner">
        <Link to="/" className="top-bar-brand" aria-label="Waypoint home">
          <span className="brand-mark">
            <span className="dot dot-a" />
            <span className="line" />
            <span className="dot dot-b" />
          </span>
          {!title && <span className="top-bar-brand-text">Waypoint</span>}
        </Link>

        {title && <span className="top-bar-title">{title}</span>}

        <div className="top-bar-actions">
          {session ? (
            <>
              <Link to="/notifications" className="top-bar-icon-btn" aria-label="Notifications">
                <Bell size={19} />
                {unread > 0 && <span className="top-bar-badge">{unread > 9 ? '9+' : unread}</span>}
              </Link>
              <Link to="/account" className="top-bar-avatar" aria-label="Account">{initial}</Link>
            </>
          ) : (
            <Link to="/login" className="btn btn-primary btn-sm">Sign in</Link>
          )}
        </div>
      </div>
    </header>
  )
}

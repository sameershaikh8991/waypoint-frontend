import { NavLink } from 'react-router-dom'
import { Home as HomeIcon, Search, CarFront, ClipboardList, User, LogIn } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

// Base tabs are always visible. Driver-facing tabs (offering rides, managing
// your rides, account) only make sense once you're signed in, so they're
// appended dynamically below rather than living permanently in the tab bar.
const BASE_TABS = [
  { to: '/', label: 'Home', Icon: HomeIcon, end: true },
  { to: '/find', label: 'Find', Icon: Search }
]

const DRIVER_TABS = [
  { to: '/post', label: 'Offer', Icon: CarFront },
  { to: '/my-rides', label: 'Rides', Icon: ClipboardList },
  { to: '/account', label: 'Account', Icon: User }
]

const GUEST_TAB = { to: '/login', label: 'Sign in', Icon: LogIn }

export default function BottomNav({ unread = 0 }) {
  const { session } = useAuth()

  const tabs = session ? [...BASE_TABS, ...DRIVER_TABS] : [...BASE_TABS, GUEST_TAB]

  return (
    <nav className="bottom-nav" role="navigation" aria-label="Primary">
      <div className="bottom-nav-inner">
        {tabs.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) => `bottom-nav-item${isActive ? ' bottom-nav-item-active' : ''}`}
          >
            {({ isActive }) => (
              <>
                <span className="bottom-nav-icon">
                  <tab.Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
                  {tab.label === 'Account' && unread > 0 && (
                    <span className="bottom-nav-badge">{unread > 9 ? '9+' : unread}</span>
                  )}
                </span>
                <span className="bottom-nav-label">{tab.label}</span>
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

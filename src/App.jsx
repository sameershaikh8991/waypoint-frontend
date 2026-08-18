import { useEffect, useState } from 'react'
import { Routes, Route, useLocation } from 'react-router-dom'
import TopBar from './components/TopBar'
import BottomNav from './components/BottomNav'
import ProtectedRoute from './components/ProtectedRoute'
import { useAuth } from './context/AuthContext'
import { api } from './lib/apiClient'

import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ForgotPassword from './pages/ForgotPassword'
import FindRides from './pages/FindRides'
import PostRide from './pages/PostRide'
import EditRide from './pages/EditRide'
import MyRides from './pages/MyRides'
import MyCars from './pages/MyCars'
import RideDetails from './pages/RideDetails'
import Notifications from './pages/Notifications'
import Account from './pages/Account'

export default function App() {
  const { session } = useAuth()
  const location = useLocation()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!session) {
      setUnread(0)
      return
    }
    const loadUnread = () => {
      api.unreadNotificationCount().then((res) => setUnread(res.count)).catch(() => {})
    }
    loadUnread()
    const interval = setInterval(loadUnread, 20000) // poll every 20s
    return () => clearInterval(interval)
    // Re-poll immediately whenever the user navigates (e.g. back from Notifications page)
  }, [session, location.pathname])

  return (
    <div className="app-shell">
      <TopBar unread={unread} />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<Home unread={unread} />} />
          <Route path="/login" element={<Login />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/find" element={<FindRides />} />
          <Route path="/post" element={<ProtectedRoute><PostRide /></ProtectedRoute>} />
          <Route path="/ride/:id/edit" element={<ProtectedRoute><EditRide /></ProtectedRoute>} />
          <Route path="/my-rides" element={<ProtectedRoute><MyRides /></ProtectedRoute>} />
          <Route path="/cars" element={<ProtectedRoute><MyCars /></ProtectedRoute>} />
          <Route path="/ride/:id" element={<RideDetails />} />
          <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="/account" element={<Account />} />
        </Routes>
      </main>
      <BottomNav unread={unread} />
    </div>
  )
}

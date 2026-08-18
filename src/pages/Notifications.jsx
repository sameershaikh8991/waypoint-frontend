import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../lib/apiClient'

const ICONS = {
  BOOKING_REQUESTED: '🙋',
  BOOKING_CONFIRMED: '✅',
  BOOKING_DECLINED: '✕',
  BOOKING_CANCELLED: '⚠️',
  PAYMENT_RECEIVED: '💸',
  PAYMENT_REQUESTED: '🧾'
}

function timeAgo(iso) {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

export default function Notifications() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    setItems(await api.myNotifications())
    setLoading(false)
  }

  useEffect(() => { load() }, [])

  const handleClick = async (n) => {
    if (!n.read) {
      await api.markNotificationRead(n.id)
      setItems((prev) => prev.map((x) => (x.id === n.id ? { ...x, read: true } : x)))
    }
  }

  const handleMarkAll = async () => {
    await api.markAllNotificationsRead()
    setItems((prev) => prev.map((x) => ({ ...x, read: true })))
  }

  const unreadCount = items.filter((n) => !n.read).length

  return (
    <div className="page">
      <div className="ride-detail-header">
        <h1>Notifications</h1>
        {unreadCount > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={handleMarkAll}>Mark all read</button>
        )}
      </div>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : items.length === 0 ? (
        <div className="empty-state">Nothing yet. Booking requests and updates will show up here.</div>
      ) : (
        <div className="notif-list">
          {items.map((n) => (
            <Link
              to={n.rideId ? `/ride/${n.rideId}` : '#'}
              key={n.id}
              className={`notif-row ${n.read ? '' : 'notif-unread'}`}
              onClick={() => handleClick(n)}
            >
              <span className="notif-icon">{ICONS[n.type] || '🔔'}</span>
              <div className="notif-body">
                <div className="notif-title">{n.title}</div>
                <div className="notif-message">{n.message}</div>
                <div className="notif-time">{timeAgo(n.createdAt)}</div>
              </div>
              {!n.read && <span className="notif-dot" />}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { api } from '../lib/apiClient'
import RideCard from '../components/RideCard'

export default function MyRides() {
  const [tab, setTab] = useState('driving')
  const [driving, setDriving] = useState([])
  const [riding, setRiding] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      const [drivingRides, bookings] = await Promise.all([
        api.myDrivingRides(),
        api.myRidingHistory()
      ])
      setDriving(drivingRides)
      setRiding(bookings)
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div className="page">
      <h1>My rides</h1>

      <div className="tabs">
        <button className={`tab ${tab === 'driving' ? 'tab-active' : ''}`} onClick={() => setTab('driving')}>
          Rides I'm offering ({driving.length})
        </button>
        <button className={`tab ${tab === 'riding' ? 'tab-active' : ''}`} onClick={() => setTab('riding')}>
          Rides I've joined ({riding.length})
        </button>
      </div>

      {loading ? (
        <p className="muted">Loading…</p>
      ) : tab === 'driving' ? (
        driving.length === 0 ? (
          <div className="empty-state">You haven't offered any rides yet.</div>
        ) : (
          <div className="ride-list">
            {driving.map((ride) => <RideCard ride={ride} key={ride.id} />)}
          </div>
        )
      ) : riding.length === 0 ? (
        <div className="empty-state">You haven't joined any rides yet.</div>
      ) : (
        <div className="ride-list">
          {riding.map((b) => (
            <div key={b.bookingId} className="booking-wrap">
              <RideCard ride={b.ride} />
              <span className={`badge badge-${b.status.toLowerCase()} booking-status-chip`}>Your booking: {b.status.toLowerCase()}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

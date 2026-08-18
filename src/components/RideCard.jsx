import { Link } from 'react-router-dom'
import RouteLine from './RouteLine'
import StatusBadge from './StatusBadge'

function formatTime(iso) {
  const d = new Date(iso)
  return d.toLocaleString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

export default function RideCard({ ride }) {
  return (
    <Link to={`/ride/${ride.id}`} className="ride-card">
      <div className="ride-card-top">
        <span className="ride-time">{formatTime(ride.departureTime)}</span>
        <StatusBadge status={ride.status} />
      </div>

      <RouteLine source={ride.source} destination={ride.destination} stops={ride.stops || []} compact />

      <div className="ride-card-bottom">
        <div className="ride-driver">
          <span className="avatar-dot" />
          {ride.driver?.fullName || 'Driver'}
          {ride.car && (
            <span className="ride-car-chip">
              {ride.car.make} {ride.car.model}
            </span>
          )}
        </div>
        <div className="ride-meta">
          <span className="ride-seats">{ride.availableSeats} seat{ride.availableSeats === 1 ? '' : 's'} left</span>
          <span className="ride-price">₹{Number(ride.pricePerSeat).toFixed(0)}/seat</span>
        </div>
      </div>
    </Link>
  )
}

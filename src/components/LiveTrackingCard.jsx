import { useEffect, useRef, useState } from 'react'
import { api } from '../lib/apiClient'
import LiveMap from './LiveMap'

const POLL_INTERVAL_MS = 6000

function timeAgo(iso) {
  if (!iso) return ''
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  return `${minutes}m ago`
}

/**
 * Shown on a ride's detail page while status === 'ONGOING'.
 * - Driver: shares their live position via the browser Geolocation API.
 * - Rider (with a booking): polls the backend for the driver's last position.
 */
export default function LiveTrackingCard({ rideId, isDriver }) {
  const [sharing, setSharing] = useState(false)
  const [error, setError] = useState('')
  const [location, setLocation] = useState(null) // { lat, lng, updatedAt }
  const watchIdRef = useRef(null)
  const pollRef = useRef(null)

  // --- Driver: push location updates ---
  const startSharing = () => {
    if (!('geolocation' in navigator)) {
      setError('Geolocation is not supported by this browser.')
      return
    }
    setError('')
    setSharing(true)
    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords
        try {
          const res = await api.updateRideLocation(rideId, latitude, longitude)
          setLocation({ lat: res.lat, lng: res.lng, updatedAt: res.updatedAt })
        } catch (err) {
          setError(err.message)
        }
      },
      (err) => setError(err.message || 'Could not read your location'),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    )
  }

  const stopSharing = () => {
    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current)
      watchIdRef.current = null
    }
    setSharing(false)
  }

  useEffect(() => () => stopSharing(), []) // cleanup on unmount

  // --- Rider: poll for location ---
  useEffect(() => {
    if (isDriver) return

    let cancelled = false
    const poll = async () => {
      try {
        const res = await api.getRideLocation(rideId)
        if (!cancelled) {
          setLocation(res.lat != null ? { lat: res.lat, lng: res.lng, updatedAt: res.updatedAt } : null)
          setError('')
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }

    poll()
    pollRef.current = setInterval(poll, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      clearInterval(pollRef.current)
    }
  }, [rideId, isDriver])

  return (
    <div className="card">
      <h3>Live driver location</h3>

      {isDriver && (
        <div style={{ marginBottom: '0.8rem' }}>
          {!sharing ? (
            <button type="button" className="btn btn-primary" onClick={startSharing}>
              Start sharing my location
            </button>
          ) : (
            <button type="button" className="btn btn-ghost" onClick={stopSharing}>
              Stop sharing
            </button>
          )}
        </div>
      )}

      {error && <div className="form-error">{error}</div>}

      {location ? (
        <>
          <p className="muted" style={{ marginBottom: '0.6rem' }}>
            Last updated {timeAgo(location.updatedAt)} &middot; {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
          </p>
          <LiveMap lat={location.lat} lng={location.lng} />
          <a
            className="btn btn-secondary btn-sm"
            style={{ marginTop: '0.6rem', display: 'inline-block' }}
            href={`https://www.google.com/maps?q=${location.lat},${location.lng}`}
            target="_blank"
            rel="noreferrer"
          >
            Open in Google Maps
          </a>
        </>
      ) : (
        <p className="muted">
          {isDriver ? 'Not sharing yet — tap the button above to start.' : 'Waiting for the driver to share their location…'}
        </p>
      )}
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { api } from '../lib/apiClient'
import { useAuth } from '../context/AuthContext'
import LocationAutocomplete from '../components/LocationAutocomplete'

// Local datetime input wants "YYYY-MM-DDTHH:mm" with no timezone/seconds.
function toLocalInputValue(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default function EditRide() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [cars, setCars] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState('')

  const [popup, setPopup] = useState({ show: false, message: '' })
  const showPopup = (message) => {
    setPopup({ show: true, message })
    setTimeout(() => setPopup({ show: false, message: '' }), 3000)
  }
  const closePopup = () => setPopup({ show: false, message: '' })

  const [form, setForm] = useState(null)
  const [stops, setStops] = useState([{ stopName: '', lat: null, lng: null, estimatedTime: '' }])

  useEffect(() => {
    Promise.all([api.getRide(id), api.myCars()])
      .then(([ride, myCars]) => {
        setCars(myCars)

        if (!user || ride.driver?.id !== user.id) {
          setLoadError("You can only edit rides you're driving.")
          return
        }
        if (ride.status !== 'SCHEDULED') {
          setLoadError('This ride can no longer be edited — it has already started, finished, or been cancelled.')
          return
        }

        setForm({
          carId: ride.car?.id || '',
          source: ride.source,
          sourceLat: ride.sourceLat,
          sourceLng: ride.sourceLng,
          destination: ride.destination,
          destinationLat: ride.destinationLat,
          destinationLng: ride.destinationLng,
          departureTime: toLocalInputValue(ride.departureTime),
          // ride.availableSeats is what's still OPEN; the form wants the
          // TOTAL seats offered, so add back whatever's already booked.
          availableSeats: ride.availableSeats + (ride.bookedSeats || 0),
          pricePerSeat: ride.pricePerSeat,
          totalPrice: ride.totalPrice,
          notes: ride.notes || ''
        })

        setStops(
          ride.stops?.length
            ? ride.stops.map((s) => ({
                stopName: s.stopName,
                lat: s.lat,
                lng: s.lng,
                estimatedTime: s.estimatedTime || ''
              }))
            : [{ stopName: '', lat: null, lng: null, estimatedTime: '' }]
        )
      })
      .catch((err) => setLoadError(err.message))
      .finally(() => setLoading(false))
  }, [id, user])

  const updateStop = (i, field, value) => {
    const next = [...stops]
    next[i] = { ...next[i], [field]: value }
    setStops(next)
  }

  const updateStopLocation = (i, loc) => {
    const next = [...stops]
    next[i] = { ...next[i], stopName: loc.name, lat: loc.lat, lng: loc.lng }
    setStops(next)
  }

  const addStop = () => setStops([...stops, { stopName: '', lat: null, lng: null, estimatedTime: '' }])
  const removeStop = (i) => setStops(stops.filter((_, idx) => idx !== i))

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!form.carId) {
      showPopup('Register a car first from "My cars".')
      return
    }
    if (!form.sourceLat || !form.destinationLat) {
      showPopup('Pick a source and destination from the dropdown.')
      return
    }
    if (!form.departureTime) {
      showPopup('Please select a departure time.')
      return
    }
    if (!form.pricePerSeat || Number(form.pricePerSeat) <= 0) {
      showPopup('Price per seat must be greater than ₹0.')
      return
    }

    setSaving(true)
    try {
      const validStops = stops
        .filter((s) => s.stopName.trim() !== '')
        .map((s) => ({
          stopName: s.stopName,
          lat: s.lat,
          lng: s.lng,
          estimatedTime: s.estimatedTime || null
        }))

      await api.updateRide(id, {
        carId: Number(form.carId),
        source: form.source,
        sourceLat: form.sourceLat,
        sourceLng: form.sourceLng,
        destination: form.destination,
        destinationLat: form.destinationLat,
        destinationLng: form.destinationLng,
        departureTime: form.departureTime,
        availableSeats: Number(form.availableSeats),
        pricePerSeat: Number(form.pricePerSeat) || 0,
        totalPrice: Number(form.totalPrice) || 0,
        notes: form.notes,
        stops: validStops
      })

      navigate(`/ride/${id}`)
    } catch (err) {
      const message =
        err.fieldErrors?.departureTime ||
        err.fieldErrors?.source ||
        err.fieldErrors?.destination ||
        err.message ||
        'Failed to save changes.'
      showPopup(message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <div className="page-loading">Loading ride…</div>

  if (loadError) {
    return (
      <div className="page">
        <h1>Edit ride</h1>
        <div className="empty-state">{loadError}</div>
        <Link className="btn btn-ghost" to={`/ride/${id}`} style={{ marginTop: '1rem', display: 'inline-block' }}>
          &larr; Back to ride
        </Link>
      </div>
    )
  }

  return (
    <div className="page">
      {popup.show && (
        <div className="error-popup">
          <span className="error-popup-icon">⚠️</span>
          <span className="error-popup-message">{popup.message}</span>
          <button type="button" className="error-popup-close" onClick={closePopup} aria-label="Close">×</button>
        </div>
      )}

      <Link to={`/ride/${id}`} className="back-link">&larr; Back to ride</Link>

      <h1>Edit ride</h1>
      <p className="page-sub">You can only edit a ride before it starts.</p>

      <form className="card form-grid" onSubmit={handleSubmit}>
        <label>
          Car
          <select value={form.carId} onChange={(e) => setForm({ ...form, carId: e.target.value })}>
            {cars.map((c) => (
              <option key={c.id} value={c.id}>
                {c.make} {c.model} &middot; {c.plateNumber} &middot; {c.seats} seats
              </option>
            ))}
          </select>
        </label>

        <div className="form-row">
          <label>
            Source
            <LocationAutocomplete
              required
              placeholder="Search pickup point…"
              value={form.source}
              onChange={(loc) => setForm({ ...form, source: loc.name, sourceLat: loc.lat, sourceLng: loc.lng })}
            />
          </label>

          <label>
            Destination
            <LocationAutocomplete
              required
              placeholder="Search drop point…"
              value={form.destination}
              onChange={(loc) => setForm({ ...form, destination: loc.name, destinationLat: loc.lat, destinationLng: loc.lng })}
            />
          </label>
        </div>

        <fieldset className="stops-fieldset">
          <legend>Mid-stops (optional)</legend>

          {stops.map((s, i) => (
            <div className="form-row stop-row" key={i}>
              <LocationAutocomplete
                placeholder={`Search stop ${i + 1} location…`}
                value={s.stopName}
                onChange={(loc) => updateStopLocation(i, loc)}
              />
              <input
                type="datetime-local"
                value={s.estimatedTime}
                onChange={(e) => updateStop(i, 'estimatedTime', e.target.value)}
              />
              {stops.length > 1 && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => removeStop(i)}>Remove</button>
              )}
            </div>
          ))}

          <div className="stop-actions">
            <button type="button" className="btn btn-secondary btn-sm" onClick={addStop}>+ Add another stop</button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setStops([{ stopName: '', lat: null, lng: null, estimatedTime: '' }])}
            >
              Clear stops
            </button>
          </div>
        </fieldset>

        <div className="form-row">
          <label>
            Departure time
            <input
              required
              type="datetime-local"
              value={form.departureTime}
              onChange={(e) => setForm({ ...form, departureTime: e.target.value })}
            />
          </label>

          <label>
            Total seats offered
            <input
              required
              type="number"
              min={1}
              max={8}
              value={form.availableSeats}
              onChange={(e) => setForm({ ...form, availableSeats: e.target.value })}
            />
          </label>

          <label>
            Price per seat (₹)
            <input
              type="number"
              min={0}
              step="1"
              value={form.pricePerSeat}
              onChange={(e) => setForm({ ...form, pricePerSeat: e.target.value })}
            />
          </label>
        </div>

        <div className="form-row">
          <label>
            Total ride price (₹)
            <input
              type="number"
              min={0}
              step="1"
              value={form.totalPrice}
              onChange={(e) => setForm({ ...form, totalPrice: e.target.value })}
            />
            <span className="field-hint">
              What the whole trip is worth to you — used for your payout summary, separate from the per-seat price riders see.
            </span>
          </label>
        </div>

        <label>
          Notes for riders
          <textarea
            rows={3}
            placeholder="AC car, one small bag per rider, no smoking."
            value={form.notes}
            onChange={(e) => setForm({ ...form, notes: e.target.value })}
          />
        </label>

        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </form>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { api } from '../lib/apiClient'
import LocationAutocomplete from '../components/LocationAutocomplete'
import { useToast } from '../context/ToastContext'

export default function PostRide() {
  const navigate = useNavigate()

  const { showSuccess } = useToast()

  const [cars, setCars] = useState([])
  const [loadingCars, setLoadingCars] = useState(true)
  const [saving, setSaving] = useState(false)

  const [popup, setPopup] = useState({
    show: false,
    message: ''
  })

  const [form, setForm] = useState({
    carId: '',
    source: '',
    sourceLat: null,
    sourceLng: null,
    destination: '',
    destinationLat: null,
    destinationLng: null,
    departureTime: '',
    availableSeats: 3,
    pricePerSeat: 0,
    totalPrice: 0,
    notes: ''
  })

  const [stops, setStops] = useState([
    {
      stopName: '',
      lat: null,
      lng: null,
      estimatedTime: ''
    }
  ])

  // Show popup
  const showPopup = (message) => {
    setPopup({
      show: true,
      message
    })

    setTimeout(() => {
      setPopup({
        show: false,
        message: ''
      })
    }, 3000)
  }

  // Close popup manually
  const closePopup = () => {
    setPopup({
      show: false,
      message: ''
    })
  }

  useEffect(() => {
    api.myCars()
      .then((data) => {
        setCars(data)

        if (data.length > 0) {
          setForm((f) => ({
            ...f,
            carId: data[0].id,
            availableSeats: data[0].seats
          }))
        }

        setLoadingCars(false)
      })
      .catch(() => {
        setLoadingCars(false)
        showPopup('Failed to load your cars.')
      })
  }, [])

  const updateStop = (i, field, value) => {
    const next = [...stops]

    next[i] = {
      ...next[i],
      [field]: value
    }

    setStops(next)
  }

  const updateStopLocation = (i, loc) => {
    const next = [...stops]

    next[i] = {
      ...next[i],
      stopName: loc.name,
      lat: loc.lat,
      lng: loc.lng
    }

    setStops(next)
  }

  const addStop = () => {
    setStops([
      ...stops,
      {
        stopName: '',
        lat: null,
        lng: null,
        estimatedTime: ''
      }
    ])
  }

  const removeStop = (i) => {
    setStops(
      stops.filter((_, idx) => idx !== i)
    )
  }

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

      const ride = await api.createRide({
        carId: Number(form.carId),

        source: form.source,
        sourceLat: form.sourceLat,
        sourceLng: form.sourceLng,

        destination: form.destination,
        destinationLat: form.destinationLat,
        destinationLng: form.destinationLng,

        departureTime: form.departureTime,

        availableSeats: Number(form.availableSeats),

        pricePerSeat:
          Number(form.pricePerSeat) || 0,

        totalPrice:
          Number(form.totalPrice) || 0,

        notes: form.notes,

        stops: validStops
      })

      showSuccess('Ride posted successfully!')
      navigate(`/ride/${ride.id}`)
    } catch (err) {
      const message =
        err.fieldErrors?.departureTime ||
        err.fieldErrors?.source ||
        err.fieldErrors?.destination ||
        err.message ||
        'Failed to publish ride.'

      showPopup(message)
    } finally {
      setSaving(false)
    }
  }

  if (!loadingCars && cars.length === 0) {
    return (
      <div className="page">

        <h1>Offer a ride</h1>

        <div className="empty-state">
          You need a registered car before you can offer a ride.

          <br />

          <Link
            className="btn btn-primary"
            to="/cars"
            style={{
              marginTop: '1rem',
              display: 'inline-block'
            }}
          >
            Register a car
          </Link>
        </div>

      </div>
    )
  }

  return (
    <div className="page">

      {/* Error Popup */}
      {popup.show && (
        <div className="error-popup">
          <span className="error-popup-icon">
            ⚠️
          </span>

          <span className="error-popup-message">
            {popup.message}
          </span>

          <button
            type="button"
            className="error-popup-close"
            onClick={closePopup}
            aria-label="Close"
          >
            ×
          </button>
        </div>
      )}

      <h1>Offer a ride</h1>

      <p className="page-sub">
        Plot your route, add mid-stops, and set your available seats.
      </p>

      <form
        className="card form-grid"
        onSubmit={handleSubmit}
      >

        {/* Car */}
        <label>
          Car

          <select
            value={form.carId}
            onChange={(e) =>
              setForm({
                ...form,
                carId: e.target.value
              })
            }
          >
            {cars.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.make} {c.model} &middot; {c.plateNumber} &middot; {c.seats} seats
              </option>
            ))}
          </select>
        </label>

        {/* Source / Destination */}
        <div className="form-row">

          <label>
            Source

            <LocationAutocomplete
              required
              placeholder="Search pickup point…"
              value={form.source}
              onChange={(loc) =>
                setForm({
                  ...form,
                  source: loc.name,
                  sourceLat: loc.lat,
                  sourceLng: loc.lng
                })
              }
            />
          </label>

          <label>
            Destination

            <LocationAutocomplete
              required
              placeholder="Search drop point…"
              value={form.destination}
              onChange={(loc) =>
                setForm({
                  ...form,
                  destination: loc.name,
                  destinationLat: loc.lat,
                  destinationLng: loc.lng
                })
              }
            />
          </label>

        </div>

        {/* Mid Stops */}
  {/* Mid Stops */}
<fieldset className="stops-fieldset">
  <legend>Mid-stops (optional)</legend>

  {stops.map((s, i) => (
    <div
      className="form-row stop-row"
      key={i}
    >
      <LocationAutocomplete
        placeholder={`Search stop ${i + 1} location…`}
        value={s.stopName}
        onChange={(loc) =>
          updateStopLocation(i, loc)
        }
      />

      <input
        type="datetime-local"
        value={s.estimatedTime}
        onChange={(e) =>
          updateStop(
            i,
            'estimatedTime',
            e.target.value
          )
        }
      />

      {stops.length > 1 && (
        <button
          type="button"
          className="btn btn-ghost btn-sm"
          onClick={() => removeStop(i)}
        >
          Remove
        </button>
      )}
    </div>
  ))}

  <div className="stop-actions">
    <button
      type="button"
      className="btn btn-secondary btn-sm"
      onClick={addStop}
    >
      + Add another stop
    </button>

    <button
      type="button"
      className="btn btn-ghost btn-sm"
      onClick={() =>
        setStops([
          {
            stopName: '',
            lat: null,
            lng: null,
            estimatedTime: ''
          }
        ])
      }
    >
      Clear stops
    </button>
  </div>
</fieldset>

        {/* Departure / Seats / Price */}
        <div className="form-row">

          <label>
            Departure time

            <input
              required
              type="datetime-local"
              value={form.departureTime}
              onChange={(e) =>
                setForm({
                  ...form,
                  departureTime: e.target.value
                })
              }
            />
          </label>

          <label>
            Available seats

            <input
              required
              type="number"
              min={1}
              max={8}
              value={form.availableSeats}
              onChange={(e) =>
                setForm({
                  ...form,
                  availableSeats: e.target.value
                })
              }
            />
          </label>

          <label>
            Price per seat (₹)

            <input
              type="number"
              min={0}
              step="1"
              value={form.pricePerSeat}
              onChange={(e) =>
                setForm({
                  ...form,
                  pricePerSeat: e.target.value
                })
              }
            />
          </label>

        </div>

        {/* Total Price */}
        {/* <div className="form-row">

          <label>
            Total ride price (₹)

            <input
              type="number"
              min={0}
              step="1"
              value={form.totalPrice}
              onChange={(e) =>
                setForm({
                  ...form,
                  totalPrice: e.target.value
                })
              }
            />

            <span className="field-hint">
              What the whole trip is worth to you — used
              for your payout summary, separate from the
              per-seat price riders see.
            </span>
          </label>

        </div> */}

        {/* Notes */}
        <label>
          Notes for riders

          <textarea
            rows={3}
            placeholder="AC car, one small bag per rider, no smoking."
            value={form.notes}
            onChange={(e) =>
              setForm({
                ...form,
                notes: e.target.value
              })
            }
          />
        </label>

        {/* Submit */}
        <button
          className="btn btn-primary"
          disabled={saving}
        >
          {saving
            ? 'Publishing…'
            : 'Publish ride'}
        </button>

      </form>
    </div>
  )
}
import { useEffect, useState } from 'react'
import { api } from '../lib/apiClient'
import { useAuth } from '../context/AuthContext'

const emptyForm = { make: '', model: '', color: '', plateNumber: '', seats: 4 }

export default function MyCars() {
  const { profile, refreshProfile } = useAuth()
  const [cars, setCars] = useState([])
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [upiId, setUpiId] = useState('')
  const [upiSaving, setUpiSaving] = useState(false)
  const [upiError, setUpiError] = useState('')
  const [upiSaved, setUpiSaved] = useState(false)

  const loadCars = async () => {
    setLoading(true)
    try {
      setCars(await api.myCars())
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadCars() }, [])
  useEffect(() => { setUpiId(profile?.upiId || '') }, [profile?.upiId])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)
    try {
      await api.addCar({ ...form, seats: Number(form.seats) })
      await refreshProfile() // picks up isDriver flip
      setForm(emptyForm)
      loadCars()
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    await api.deleteCar(id)
    loadCars()
  }

  const handleSaveUpi = async (e) => {
    e.preventDefault()
    setUpiError('')
    setUpiSaved(false)
    setUpiSaving(true)
    try {
      await api.updateUpiId(upiId)
      await refreshProfile()
      setUpiSaved(true)
    } catch (err) {
      setUpiError(err.message)
    } finally {
      setUpiSaving(false)
    }
  }

  return (
    <div className="page">
      <h1>My cars</h1>
      <p className="page-sub">Register a car to start offering rides as a driver.</p>

      <form className="card form-grid" onSubmit={handleSubmit}>
        {error && <div className="form-error">{error}</div>}

        <label>
          Make
          <input required placeholder="Maruti Suzuki" value={form.make}
            onChange={(e) => setForm({ ...form, make: e.target.value })} />
        </label>
        <label>
          Model
          <input required placeholder="Swift" value={form.model}
            onChange={(e) => setForm({ ...form, model: e.target.value })} />
        </label>
        <label>
          Color
          <input placeholder="White" value={form.color}
            onChange={(e) => setForm({ ...form, color: e.target.value })} />
        </label>
        <label>
          Plate number
          <input required placeholder="KA 01 AB 1234" value={form.plateNumber}
            onChange={(e) => setForm({ ...form, plateNumber: e.target.value })} />
        </label>
        <label>
          Seats (excluding driver)
          <input required type="number" min={1} max={8} value={form.seats}
            onChange={(e) => setForm({ ...form, seats: e.target.value })} />
        </label>

        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Adding…' : 'Add car'}
        </button>
      </form>

      <h2 className="section-title">Registered cars</h2>
      {loading ? (
        <p className="muted">Loading…</p>
      ) : cars.length === 0 ? (
        <div className="empty-state">No cars yet. Add one above to become a driver.</div>
      ) : (
        <div className="car-list">
          {cars.map((car) => (
            <div className="car-row" key={car.id}>
              <div>
                <strong>{car.make} {car.model}</strong>
                <span className="muted"> &middot; {car.color || 'Unspecified color'}</span>
              </div>
              <span className="mono">{car.plateNumber}</span>
              <span>{car.seats} seats</span>
              <button className="btn btn-ghost btn-sm" onClick={() => handleDelete(car.id)}>Remove</button>
            </div>
          ))}
        </div>
      )}

      <h2 className="section-title">Payment details</h2>
      <form className="card form-grid" onSubmit={handleSaveUpi}>
        <p className="muted" style={{ marginTop: 0 }}>
          Riders pay you directly by UPI once you confirm their booking. Set your
          UPI ID here so it shows up on their payment screen.
        </p>
        {upiError && <div className="form-error">{upiError}</div>}
        {upiSaved && !upiError && <div className="form-notice">UPI ID saved.</div>}
        <label>
          Your UPI ID
          <input placeholder="yourname@okhdfcbank" value={upiId}
            onChange={(e) => { setUpiId(e.target.value); setUpiSaved(false) }} />
        </label>
        <button className="btn btn-secondary" disabled={upiSaving || !upiId}>
          {upiSaving ? 'Saving…' : 'Save UPI ID'}
        </button>
      </form>
    </div>
  )
}

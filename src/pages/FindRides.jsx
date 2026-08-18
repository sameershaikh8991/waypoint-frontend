import { useEffect, useState } from 'react'
import { api } from '../lib/apiClient'
import RideCard from '../components/RideCard'
import LocationAutocomplete from '../components/LocationAutocomplete'

export default function FindRides() {
  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [filters, setFilters] = useState({ source: '', destination: '', date: '' })

  const loadRides = async () => {
    setLoading(true)
    setError('')
    try {
      setRides(await api.searchRides(filters))
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadRides() }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    loadRides()
  }

  return (
    <div className="page">
      <h1>Find a ride</h1>
      <p className="page-sub">Search by route or browse everything scheduled right now.</p>

      <form className="search-bar" onSubmit={handleSearch}>
                  <label>
                    From
                    <LocationAutocomplete
                      required
                      placeholder="Search pickup point…"
                      value={filters.source}
                      onChange={(loc) => setFilters({ ...filters, source: loc.name, sourceLat: loc.lat, sourceLng: loc.lng })}
                    />
                  </label>

        {/* <input
          placeholder="From"
          value={filters.source}
          onChange={(e) => setFilters({ ...filters, source: e.target.value })}
        /> */}

                          <label>
                    To
                    <LocationAutocomplete
                      required
                      placeholder="Search pickup point…"
                      value={filters.destination}
                      onChange={(loc) => setFilters({ ...filters, destination: loc.name, destinationLat: loc.lat, destinationLng: loc.lng })}
                    />
                  </label>

        {/* <input
          placeholder="To"
          value={filters.destination}
          onChange={(e) => setFilters({ ...filters, destination: e.target.value })}
        /> */}
        {/* <input
          type="date"
          value={filters.date}
          onChange={(e) => setFilters({ ...filters, date: e.target.value })}
        /> */}
        <button className="btn btn-primary" type="submit">Search</button>
      </form>

      {error && <div className="form-error">{error}</div>}

      {loading ? (
        <p className="muted">Loading rides…</p>
      ) : rides.length === 0 ? (
        <div className="empty-state">No rides match yet. Try widening your search, or offer one yourself.</div>
      ) : (
        <div className="ride-list">
          {rides.map((ride) => (
            <RideCard ride={ride} key={ride.id} />
          ))}
        </div>
      )}
    </div>
  )
}

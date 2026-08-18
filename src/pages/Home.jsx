import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, MapPin, Flag, ArrowUpDown, CarFront } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { api } from '../lib/apiClient'
import RideCard from '../components/RideCard'
import LocationAutocomplete from '../components/LocationAutocomplete'

export default function Home() {
  const { session, profile } = useAuth()

  const [rides, setRides] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [searched, setSearched] = useState(false)

  const [filters, setFilters] = useState({ source: '', destination: '', date: '' })

  const loadRides = async (params) => {
    setLoading(true)
    setError('')
    try {
      const results = await api.searchRides(params)
      setRides(results)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Show a handful of upcoming rides by default so home never feels empty.
  useEffect(() => {
    loadRides({})
  }, [])

  const handleSearch = (e) => {
    e.preventDefault()
    setSearched(true)
    loadRides(filters)
  }

  const swapDirections = () => {
    setFilters((f) => ({ ...f, source: f.destination, destination: f.source }))
  }

  return (
    <div className="home-dashboard">

      {/* --------------------------------
          HERO
      -------------------------------- */}
      <div className="home-hero">
        <span className="home-hero-chip">Every seat has a story</span>
        <h1 className="home-hero-title">
          {session ? `Hey, ${(profile?.fullName || 'there').split(' ')[0]} 👋` : 'Plot the route.\nSplit the ride.'}
        </h1>
        <p className="home-hero-sub">
          {session
            ? 'Where are you headed today?'
            : 'Find drivers headed your way, or offer up your empty seats.'}
        </p>
      </div>

      {/* --------------------------------
          SEARCH CARD
      -------------------------------- */}
      {/* <form className="search-card" onSubmit={handleSearch}>
        <div className="search-field-group">
          <div className="search-field">
            <span className="search-field-icon"><MapPin size={17} /></span>
            <input
              placeholder="Leaving from"
              value={filters.source}
              onChange={(e) => setFilters({ ...filters, source: e.target.value })}
            />
          </div>

          <button
            type="button"
            className="search-swap-btn"
            onClick={swapDirections}
            aria-label="Swap source and destination"
          >
            <ArrowUpDown size={14} />
          </button>

          <div className="search-field">
            <span className="search-field-icon"><Flag size={17} /></span>
            <input
              placeholder="Going to"
              value={filters.destination}
              onChange={(e) => setFilters({ ...filters, destination: e.target.value })}
            />
          </div>
        </div>

        <button className="btn btn-primary btn-block search-submit" type="submit">
          <Search size={17} />
          Search rides
        </button>
      </form> */}

      {/* <form className="search-card" onSubmit={handleSearch}>
  <div className="search-field-group">
    
    <div className="search-field">
      <span className="search-field-icon">
        <MapPin size={17} />
      </span>

      <LocationAutocomplete
        required
        placeholder="Leaving from"
        value={filters.source}
        onChange={(loc) =>
          setFilters({
            ...filters,
            source: loc.name,
            sourceLat: loc.lat,
            sourceLng: loc.lng,
          })
        }
      />
    </div>

    <button
      type="button"
      className="search-swap-btn"
      onClick={swapDirections}
      aria-label="Swap source and destination"
    >
      <ArrowUpDown size={14} />
    </button>

    <div className="search-field">
      <span className="search-field-icon">
        <Flag size={17} />
      </span>

      <LocationAutocomplete
        required
        placeholder="Going to"
        value={filters.destination}
        onChange={(loc) =>
          setFilters({
            ...filters,
            destination: loc.name,
            destinationLat: loc.lat,
            destinationLng: loc.lng,
          })
        }
      />
    </div>

  </div>

  <button
    className="btn btn-primary btn-block search-submit"
    type="submit"
  >
    <Search size={17} />
    Search rides
  </button>
</form> */}

<form className="search-card" onSubmit={handleSearch}>
  <div className="search-field-group">

    <div className="search-field">
      <span className="search-field-icon">
        <MapPin size={17} />
      </span>

      <div className="search-autocomplete">
        <LocationAutocomplete
          required
          placeholder="Leaving from"
          value={filters.source}
          onChange={(loc) =>
            setFilters({
              ...filters,
              source: loc.name,
              sourceLat: loc.lat,
              sourceLng: loc.lng,
            })
          }
        />
      </div>
    </div>

    <button
      type="button"
      className="search-swap-btn"
      onClick={swapDirections}
      aria-label="Swap source and destination"
    >
      <ArrowUpDown size={14} />
    </button>

    <div className="search-field">
      <span className="search-field-icon">
        <Flag size={17} />
      </span>

      <div className="search-autocomplete">
        <LocationAutocomplete
          required
          placeholder="Going to"
          value={filters.destination}
          onChange={(loc) =>
            setFilters({
              ...filters,
              destination: loc.name,
              destinationLat: loc.lat,
              destinationLng: loc.lng,
            })
          }
        />
      </div>
    </div>

  </div>

  <button className="btn btn-primary btn-block search-submit" type="submit">
    <Search size={17} />
    Search rides
  </button>
</form>

      {!session && (
        <Link to="/post" className="home-driver-banner">
          <span className="home-driver-banner-icon"><CarFront size={19} /></span>
          <span>
            <strong>Have a car and an empty seat?</strong>
            <span className="muted"> Sign in to start offering rides.</span>
          </span>
          <span className="home-driver-banner-arrow">›</span>
        </Link>
      )}

      {/* --------------------------------
          RESULTS
      -------------------------------- */}
      <div className="home-results">
        <div className="home-results-header">
          <h2>{searched ? 'Matching rides' : 'Upcoming rides'}</h2>
          {error && <span className="form-error">{error}</span>}
        </div>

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

    </div>
  )
}

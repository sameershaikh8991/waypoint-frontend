import { useEffect, useRef, useState } from 'react'

// Uses OpenStreetMap's free Nominatim search API — no API key needed.
// Usage policy: max ~1 request/sec, so we debounce typing before calling it.
// https://nominatim.org/release-docs/latest/api/Search/
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search'
const DEBOUNCE_MS = 600

async function searchPlaces(query) {
  if (!query || query.trim().length < 3) return []
  const params = new URLSearchParams({
    q: query,
    format: 'json',
    addressdetails: '1',
    limit: '6'
  })
  const res = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
    headers: { Accept: 'application/json' }
  })
  if (!res.ok) return []
  const data = await res.json()
  return data.map((item) => ({
    name: item.display_name,
    lat: parseFloat(item.lat),
    lng: parseFloat(item.lon)
  }))
}

// async function searchPlaces(query) {
//   if (!query || query.trim().length < 3) return []

//   const params = new URLSearchParams({
//     q: query,
//     format: 'json',
//     addressdetails: '1',
//     limit: '6'
//   })

//   const res = await fetch(`${NOMINATIM_URL}?${params.toString()}`, {
//     headers: { Accept: 'application/json' }
//   })

//   if (!res.ok) return []

//   const data = await res.json()

//   return data.map((item) => {
//     const a = item.address || {}

//     // Pick only the important parts
//     const parts = [
//       a.amenity || a.shop || a.building || a.house_number,
//       a.road,
//       a.neighbourhood || a.suburb,
//       a.city || a.town || a.village
//     ].filter(Boolean)

//     // Remove duplicates
//     const shortName = [...new Set(parts)].join(', ')

//     return {
//       name: shortName || item.display_name,
//       lat: parseFloat(item.lat),
//       lng: parseFloat(item.lon)
//     }
//   })
// }

/**
 * Type-ahead location picker. Reports back { name, lat, lng } — the lat/lng
 * come straight from Nominatim's geocoding result, so whatever the user
 * picks is exactly what gets saved with the ride.
 */
export default function LocationAutocomplete({ value, onChange, placeholder = 'Search a location…', required = false }) {
  const [query, setQuery] = useState(value || '')
  const [results, setResults] = useState([])
  const [open, setOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const debounceRef = useRef(null)
  const wrapperRef = useRef(null)

  useEffect(() => { setQuery(value || '') }, [value])

  useEffect(() => {
    const onClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', onClickOutside)
    return () => document.removeEventListener('mousedown', onClickOutside)
  }, [])

  const handleInput = (e) => {
    const text = e.target.value
    setQuery(text)
    onChange({ name: text, lat: null, lng: null }) // clear coords until a real result is picked

    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(async () => {
      setLoading(true)
      try {
        const places = await searchPlaces(text)
        setResults(places)
        setOpen(places.length > 0)
      } finally {
        setLoading(false)
      }
    }, DEBOUNCE_MS)
  }

  const pick = (place) => {
    setQuery(place.name)
    onChange(place)
    setResults([])
    setOpen(false)
  }

  return (
    <div className="location-autocomplete" ref={wrapperRef} style={{ position: 'relative' }}>
      <input
        type="text"
        required={required}
        placeholder={placeholder}
        value={query}
        onChange={handleInput}
        onFocus={() => results.length > 0 && setOpen(true)}
        autoComplete="off"
      />
      {loading && (
        <span className="muted" style={{ position: 'absolute', right: '0.6rem', top: '0.5rem', fontSize: '0.8rem' }}>
          searching…
        </span>
      )}
      {open && results.length > 0 && (
        <ul className="location-autocomplete-list">
          {results.map((place, i) => (
            <li key={i} onClick={() => pick(place)}>
              {place.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

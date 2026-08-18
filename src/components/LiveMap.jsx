import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Leaflet's default marker icons reference image files that don't resolve
// correctly under bundlers like Vite — point them at a CDN copy instead
// (still free, no API key, just static image assets).
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
})

/**
 * Free interactive map using OpenStreetMap tiles via Leaflet.
 * Moves the marker/view smoothly on lat/lng updates instead of
 * reloading an iframe on every poll.
 */
export default function LiveMap({ lat, lng, zoom = 15 }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const markerRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return
    const map = L.map(containerRef.current, { attributionControl: true }).setView([lat, lng], zoom)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(map)
    markerRef.current = L.marker([lat, lng]).addTo(map)
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!mapRef.current || lat == null || lng == null) return
    markerRef.current.setLatLng([lat, lng])
    mapRef.current.panTo([lat, lng])
  }, [lat, lng])

  return <div className="live-map" ref={containerRef} />
}

// The signature visual of the app: a vertical "transit line" that plots
// the source, every mid-stop, and the destination as stations along a route.
export default function RouteLine({ source, destination, stops = [], compact = false }) {
  const points = [
    { label: source, kind: 'origin' },
    ...stops.map((s) => ({ label: s.stopName, kind: 'stop' })),
    { label: destination, kind: 'destination' }
  ]

  return (
    <div className={`route-line ${compact ? 'route-line-compact' : ''}`}>
      {points.map((p, i) => (
        <div className={`route-point route-point-${p.kind}`} key={i}>
          <span className="route-node" />
          {i < points.length - 1 && <span className="route-track" />}
          <div className="route-label">
            <span className="route-label-text">{p.label}</span>
            {p.kind === 'stop' && <span className="route-label-tag">stop</span>}
          </div>
        </div>
      ))}
    </div>
  )
}

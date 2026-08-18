const LABELS = {
  scheduled: 'Scheduled',
  ongoing: 'On the road',
  completed: 'Completed',
  cancelled: 'Cancelled',
  pending: 'Pending',
  confirmed: 'Confirmed'
}

export default function StatusBadge({ status }) {
  const key = (status || '').toLowerCase()
  return <span className={`badge badge-${key}`}>{LABELS[key] || status}</span>
}

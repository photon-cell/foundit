function StatusBadge({ status, isResolved = false }) {
  const resolved = Boolean(isResolved)
  return (
    <span className={`status-pill status-${resolved ? 'resolved' : status}`}>
      {resolved ? 'Resolved' : status === 'lost' ? 'Lost item' : 'Found item'}
    </span>
  )
}

export default StatusBadge

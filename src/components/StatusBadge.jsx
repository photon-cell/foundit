function StatusBadge({ status }) {
  return <span className={`status-pill status-${status}`}>{status === 'lost' ? 'Lost item' : 'Found item'}</span>
}

export default StatusBadge

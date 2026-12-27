function ItemGridSkeleton({ count = 6, className = '' }) {
  return (
    <div aria-label="Loading reports" className={`item-grid skeleton-grid ${className}`} role="status">
      {Array.from({ length: count }, (_, index) => (
        <article aria-hidden="true" className="skeleton-item-card" key={index}>
          <div className="skeleton-block skeleton-item-image" />
          <div className="skeleton-item-body">
            <div className="skeleton-block skeleton-line skeleton-line-short" />
            <div className="skeleton-block skeleton-line skeleton-line-title" />
            <div className="skeleton-block skeleton-line skeleton-line-medium" />
            <div className="skeleton-item-reporter">
              <div className="skeleton-block skeleton-avatar" />
              <div className="skeleton-block skeleton-line skeleton-line-medium" />
            </div>
          </div>
        </article>
      ))}
    </div>
  )
}

function DetailSkeleton() {
  return (
    <section aria-label="Loading report" className="container skeleton-detail" role="status">
      <div className="skeleton-block skeleton-line skeleton-line-short" />
      <div className="skeleton-detail-layout">
        <div className="skeleton-block skeleton-detail-image" />
        <div className="skeleton-detail-copy">
          <div className="skeleton-block skeleton-line skeleton-line-short" />
          <div className="skeleton-block skeleton-line skeleton-line-title" />
          <div className="skeleton-block skeleton-line skeleton-line-medium" />
          <div className="skeleton-block skeleton-detail-panel" />
          <div className="skeleton-block skeleton-line skeleton-line-title" />
          <div className="skeleton-block skeleton-line" />
        </div>
      </div>
    </section>
  )
}

function DashboardSkeleton() {
  return (
    <section aria-label="Loading dashboard" className="container skeleton-dashboard" role="status">
      <div className="skeleton-block skeleton-line skeleton-line-title" />
      <div className="skeleton-dashboard-stats">
        {Array.from({ length: 3 }, (_, index) => <div className="skeleton-block skeleton-stat" key={index} />)}
      </div>
      <div className="skeleton-block skeleton-line skeleton-line-medium" />
      <div className="skeleton-dashboard-list">
        {Array.from({ length: 4 }, (_, index) => <div className="skeleton-block skeleton-dashboard-row" key={index} />)}
      </div>
    </section>
  )
}

export { DashboardSkeleton, DetailSkeleton, ItemGridSkeleton }

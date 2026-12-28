import {
  ArrowRight,
  ArrowUpRight,
  Backpack,
  Bookmark,
  Camera,
  Check,
  KeyRound,
  MapPin,
  MessageCircle,
  PawPrint,
  Plus,
  Search,
  ShieldCheck,
  Watch,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { ItemGridSkeleton } from '../components/Skeletons.jsx'
import { useAuth } from '../hooks/useAuth.js'
import { useItems } from '../hooks/useItems.js'
import { useNotifications } from '../hooks/useNotifications.js'
import { useSavedFeatures } from '../hooks/useSavedFeatures.js'
import { hasValidCoordinates } from '../utils/geo.js'

const categoryLinks = [
  { name: 'Electronics', icon: Camera },
  { name: 'Bags & luggage', icon: Backpack },
  { name: 'Accessories', icon: Watch },
  { name: 'Documents', icon: KeyRound },
  { name: 'Pets', icon: PawPrint },
]

function getItemTimestamp(item) {
  const timestamp = new Date(item.createdAt || item.date || '').getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

function HomePage() {
  const { user } = useAuth()
  const { items, loading, error, refreshItems } = useItems()
  const { savedItemIds, loading: savedFeaturesLoading } = useSavedFeatures()
  const { notifications } = useNotifications()
  const activeItems = items.filter((item) => !item.isResolved)
  const pinnedItems = activeItems.filter((item) => hasValidCoordinates(item.latitude, item.longitude))
  const unreadMessages = notifications.filter(
    (entry) => !entry.read && entry.title.toLowerCase().startsWith('new message'),
  ).length
  const recentItems = [...items]
    .filter((item) => !item.isResolved)
    .sort((first, second) => getItemTimestamp(second) - getItemTimestamp(first))
    .slice(0, 4)
  const greetingName = user?.user_metadata?.full_name?.trim().split(/\s+/)[0]
  const metrics = [
    { label: 'Active reports', value: loading ? '—' : activeItems.length, icon: Search, to: '/browse?hideResolved=true' },
    { label: 'Map pins', value: loading ? '—' : pinnedItems.length, icon: MapPin, to: '/browse?pinned=true' },
    { label: 'Saved items', value: savedFeaturesLoading ? '—' : savedItemIds.length, icon: Bookmark, to: '/browse?saved=true' },
    { label: 'Unread messages', value: unreadMessages, icon: MessageCircle, to: user ? '/messages' : '/auth' },
  ]

  return (
    <>
      <title>FoundIt — Your community hub</title>
      <div className="container home-workspace">
        <section className="home-hero peel-surface" aria-label="Community search and overview">
          <section className="home-workspace-heading" aria-labelledby="home-title">
            <div>
              <span className="eyebrow"><span className="live-dot" /> Community workspace</span>
              <h1 id="home-title">{greetingName ? `Welcome back, ${greetingName}.` : 'Find it. Bring it home.'}</h1>
              <p>Search local reports, share a find, or pick up where you left off.</p>
            </div>
            <div className="home-workspace-actions">
              <Link className="button button-outline" to="/report?status=lost">
                <Search size={16} /> Report lost
              </Link>
              <Link className="button button-primary" to="/report?status=found">
                <Plus size={16} /> Report found
              </Link>
            </div>
          </section>

          <section className="home-search-panel" aria-label="Search reports">
            <SearchBar />
            <div className="home-search-hint">
              <span><Check size={14} /> Search by item, place, color, or brand</span>
              <Link to="/browse">Advanced filters <ArrowRight size={14} /></Link>
            </div>
          </section>

          <section className="home-metrics" aria-label="Community overview">
            {metrics.map(({ label, value, icon: Icon, to }) => (
              <Link className="home-metric-card" key={label} to={to}>
                <span className="home-metric-icon"><Icon size={17} /></span>
                <span className="home-metric-copy"><small>{label}</small><strong>{value}</strong></span>
                <ArrowUpRight aria-hidden="true" className="home-metric-arrow" size={15} />
              </Link>
            ))}
          </section>
        </section>

        <section className="home-quick-launch peel-surface" aria-labelledby="quick-launch-title">
          <div className="home-section-heading">
            <div><span className="eyebrow">Jump back in</span><h2 id="quick-launch-title">Quick launch</h2></div>
            <Link className="text-link" to="/browse">Browse all <ArrowRight size={15} /></Link>
          </div>
          <div className="home-category-grid">
            {categoryLinks.map(({ name, icon: Icon }) => (
              <Link className="home-category-tile" key={name} to={`/browse?category=${encodeURIComponent(name)}`}>
                <span><Icon size={18} /></span>
                <strong>{name}</strong>
                <ArrowUpRight aria-hidden="true" size={14} />
              </Link>
            ))}
            <Link className="home-category-tile home-category-tile-map" to="/browse?pinned=true">
              <span><MapPin size={18} /></span>
              <strong>Map view</strong>
              <ArrowUpRight aria-hidden="true" size={14} />
            </Link>
          </div>
          <div className="home-status-shortcuts">
            <Link to="/browse?status=lost"><span className="home-status-dot lost" /> Lost reports <ArrowRight size={14} /></Link>
            <Link to="/browse?status=found"><span className="home-status-dot found" /> Found reports <ArrowRight size={14} /></Link>
            <Link to="/dashboard"><ShieldCheck size={15} /> My dashboard <ArrowRight size={14} /></Link>
          </div>
        </section>

        <section className="home-recent-activity peel-surface" aria-labelledby="recent-activity-title">
          <div className="home-section-heading">
            <div><span className="eyebrow">Fresh from the community</span><h2 id="recent-activity-title">Recent activity</h2></div>
            <Link className="text-link" to="/browse">See all reports <ArrowRight size={15} /></Link>
          </div>
          {loading ? <ItemGridSkeleton count={4} /> : error ? (
            <div className="data-message data-error" role="alert">
              <span>{error}</span>
              <button className="button button-outline" onClick={refreshItems} type="button">Try again</button>
            </div>
          ) : recentItems.length ? (
            <div className="item-grid home-recent-grid">
              {recentItems.map((item) => <ItemCard item={item} key={item.id} />)}
            </div>
          ) : (
            <div className="home-empty-activity">
              <span><MapPin size={19} /></span>
              <div><strong>No reports yet</strong><p>Be the first to share a lost or found item with your community.</p></div>
              <Link className="button button-primary button-small" to="/report">Create report</Link>
            </div>
          )}
        </section>
      </div>
    </>
  )
}

export default HomePage

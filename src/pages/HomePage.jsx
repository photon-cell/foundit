import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Backpack,
  Camera,
  Check,
  Heart,
  KeyRound,
  MapPin,
  PawPrint,
  ShieldCheck,
  Sparkles,
  Watch,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import ItemCard from '../components/ItemCard.jsx'
import SearchBar from '../components/SearchBar.jsx'
import { ItemGridSkeleton } from '../components/Skeletons.jsx'
import { useItems } from '../hooks/useItems.js'

const categoryLinks = [
  { name: 'Electronics', icon: Camera },
  { name: 'Bags & luggage', icon: Backpack },
  { name: 'Accessories', icon: Watch },
  { name: 'Documents', icon: KeyRound },
  { name: 'Pets', icon: PawPrint },
]

function HomePage() {
  const { items, loading, error, refreshItems } = useItems()
  const recentItems = [...items]
    .filter((item) => !item.isResolved)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4)

  return (
    <>
      <title>FoundIt — Let’s bring it home</title>
      <section className="hero-section">
        <div className="hero-glow" aria-hidden="true" />
        <div className="container hero-inner">
          <div className="hero-copy">
            <div className="eyebrow"><span className="live-dot" /> A kinder way to find what’s lost</div>
            <h1>Lost something?<br /><span>Let’s bring it home.</span></h1>
            <p className="hero-subtitle">A little help goes a long way. Find your things, return what you find, and make someone’s day.</p>
            <SearchBar />
            <div className="hero-trust">
              <div className="avatar-stack" aria-label="Community members">
                <span className="avatar avatar-photo photo-one">A</span>
                <span className="avatar avatar-photo photo-two">N</span>
                <span className="avatar avatar-photo photo-three">M</span>
                <span className="avatar avatar-more">+</span>
              </div>
              <span><strong>Every little act</strong> helps someone find their way home</span>
            </div>
          </div>
          <div className="hero-visual">
            <div className="hero-image-wrap">
              <img
                src="https://images.unsplash.com/photo-1530789253388-582c481c54b0?auto=format&fit=crop&w=1100&q=88"
                alt="A hiker looking across a Himalayan mountain valley"
              />
              <div className="image-gradient" />
              <div className="hero-photo-caption"><MapPin size={15} /> Somewhere in Nepal <span>27.7172° N</span></div>
            </div>
            <div className="floating-note found-note">
              <span className="note-icon note-green"><Check size={17} /></span>
              <span><strong>Back together</strong><small>A backpack found in Shivapuri</small></span>
              <span className="note-sparkle"><Sparkles size={15} /></span>
            </div>
            <div className="floating-note community-note">
              <span className="community-emoji">💜</span>
              <span><strong>Good things happen here</strong><small>One kind act at a time</small></span>
            </div>
            <span className="visual-orbit orbit-one" aria-hidden="true" />
            <span className="visual-orbit orbit-two" aria-hidden="true" />
          </div>
        </div>
        <div className="container hero-bottom">
          <span>START WITH WHAT YOU KNOW</span>
          <ArrowDownRight size={17} />
        </div>
      </section>

      <section className="category-section section-pad">
        <div className="container">
          <div className="section-heading category-heading">
            <div><span className="eyebrow">Find your way</span><h2>What are you looking for?</h2></div>
            <Link className="text-link" to="/browse">Explore all items <ArrowRight size={16} /></Link>
          </div>
          <div className="category-grid">
            {categoryLinks.map(({ name, icon: Icon }, index) => (
              <Link className="category-card" key={name} to={`/browse?category=${encodeURIComponent(name)}`}>
                <span className={`category-icon category-icon-${index}`}><Icon size={21} strokeWidth={1.7} /></span>
                <span>{name}</span><ArrowUpRight size={15} className="category-arrow" />
              </Link>
            ))}
          </div>
          <div className="lost-found-banners">
            <Link className="lost-found-banner lost-banner" to="/browse?status=lost">
              <span className="banner-icon"><Heart size={19} /></span>
              <span><small>Missing something?</small><strong>Browse lost items</strong></span>
              <ArrowUpRight size={17} />
            </Link>
            <Link className="lost-found-banner found-banner" to="/browse?status=found">
              <span className="banner-icon"><ShieldCheck size={19} /></span>
              <span><small>Found something?</small><strong>Browse found items</strong></span>
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </div>
      </section>

      <section className="recent-section section-pad">
        <div className="container">
          <div className="section-heading">
            <div><span className="eyebrow">A little hope, every day</span><h2>Recently reported</h2><p>Reports shared by communities across Nepal.</p></div>
            <Link className="button button-outline" to="/browse">See all reports <ArrowRight size={16} /></Link>
          </div>
          {loading ? <ItemGridSkeleton count={4} /> : error ? (
            <div className="data-message data-error" role="alert"><span>{error}</span><button className="button button-outline" onClick={refreshItems} type="button">Try again</button></div>
          ) : recentItems.length ? (
            <div className="item-grid">{recentItems.map((item) => <ItemCard item={item} key={item.id} />)}</div>
          ) : <p className="data-message">No reports have been shared yet.</p>}
        </div>
      </section>

      <section className="how-section section-pad">
        <div className="container how-layout">
          <div className="how-intro">
            <span className="eyebrow">Simple by design</span>
            <h2>It takes a community<br />to find a way back.</h2>
            <p>Little moments of looking out for each other can make a big difference. Here’s how FoundIt helps.</p>
            <Link to="/report" className="text-link">Be someone's good news <ArrowRight size={16} /></Link>
          </div>
          <div className="steps-list">
            <article className="step-card"><span className="step-number">01</span><span className="step-icon"><Camera size={19} /></span><div><h3>Share what’s missing</h3><p>Add a few details and a photo. Someone nearby might have seen it.</p></div><ArrowUpRight size={17} /></article>
            <article className="step-card"><span className="step-number">02</span><span className="step-icon"><Sparkles size={19} /></span><div><h3>Explore and connect</h3><p>Browse community reports and look for the little details that match.</p></div><ArrowUpRight size={17} /></article>
            <article className="step-card"><span className="step-number">03</span><span className="step-icon"><Heart size={19} /></span><div><h3>Make someone’s day</h3><p>Arrange a safe handover and help a treasured thing find its way home.</p></div><ArrowUpRight size={17} /></article>
          </div>
        </div>
      </section>

      <section className="home-cta-section">
        <div className="container">
          <div className="home-cta">
            <div className="cta-stars" aria-hidden="true"><Sparkles size={23} /><span /><span /></div>
            <span className="eyebrow">Every report gives hope</span>
            <h2>Someone out there<br />can help you find it.</h2>
            <p>It only takes a minute to tell the community what’s missing.</p>
            <Link className="button button-light" to="/report">Share a report <ArrowRight size={17} /></Link>
            <div className="cta-location"><MapPin size={14} /> Starting in Nepal, open to everyone</div>
          </div>
        </div>
      </section>
    </>
  )
}

export default HomePage

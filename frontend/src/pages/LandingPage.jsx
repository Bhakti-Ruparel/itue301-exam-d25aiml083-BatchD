import { Link } from 'react-router-dom'
import Footer from '../components/Footer.jsx'
import LandingNav from '../components/LandingNav.jsx'

/* ─── SVG icons (inline, zero extra dependencies) ─────────────────────── */

function IconBox() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M3 8l9 5 9-5M12 13v8" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

function IconBolt() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}

function IconRadar() {
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.3 6.3a8 8 0 1 0 11.4 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M12 12l4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  )
}

function IconCheck() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="var(--blue)" opacity="0.12" />
      <path d="M7 12l3.5 3.5L17 9" stroke="var(--blue)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/* ─── Delivery illustration (pure SVG, no stock image) ───────────────── */

function DeliveryIllustration() {
  return (
    <div className="hero-illustration" aria-hidden="true">
      {/* Dashboard card */}
      <div className="illus-card illus-card--main">
        <div className="illus-card-header">
          <span className="illus-logo-dot" />
          <span className="illus-label">SwiftParcel Dashboard</span>
        </div>
        <div className="illus-tracking-row">
          <div className="illus-tracking-icon">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
              <path d="M21 8l-9-5-9 5v8l9 5 9-5V8z" stroke="#2c68be" strokeWidth="1.8" strokeLinejoin="round" />
              <path d="M3 8l9 5 9-5M12 13v8" stroke="#2c68be" strokeWidth="1.8" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="illus-tracking-text">
            <div className="illus-tid">SP3A7F2C1D8E9B0A4F</div>
            <div className="illus-dest">→ Ahmedabad, GJ</div>
          </div>
          <span className="illus-badge illus-badge--transit">In Transit</span>
        </div>
        <div className="illus-progress">
          <div className="illus-progress-track">
            <div className="illus-progress-fill" style={{ width: '65%' }} />
          </div>
          <div className="illus-progress-steps">
            {['Booked', 'In Transit', 'Out for Delivery', 'Delivered'].map(
              (step, i) => (
                <span
                  key={step}
                  className={`illus-step ${i < 2 ? 'illus-step--done' : ''}`}
                >
                  {step}
                </span>
              )
            )}
          </div>
        </div>
      </div>

      {/* Floating stat cards */}
      <div className="illus-card illus-card--stat illus-card--tl">
        <span className="illus-stat-num">12</span>
        <span className="illus-stat-label">Active Shipments</span>
      </div>
      <div className="illus-card illus-card--stat illus-card--br">
        <span className="illus-stat-num illus-stat-num--green">98%</span>
        <span className="illus-stat-label">On-Time Delivery</span>
      </div>

      {/* Route dots decoration */}
      <svg className="illus-route-bg" viewBox="0 0 320 220" fill="none">
        <path
          d="M20 180 Q 80 60 160 100 Q 240 140 300 40"
          stroke="#2c68be"
          strokeWidth="1.5"
          strokeDasharray="6 5"
          opacity="0.18"
        />
        {[
          [20, 180],
          [160, 100],
          [300, 40],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="5" fill="#2c68be" opacity="0.25" />
        ))}
      </svg>
    </div>
  )
}

/* ─── Page sections ───────────────────────────────────────────────────── */

const services = [
  {
    icon: <IconBox />,
    title: 'Standard Delivery',
    description:
      'Reliable door-to-door delivery at the best value. Ideal for non-urgent shipments within India.',
  },
  {
    icon: <IconBolt />,
    title: 'Express Delivery',
    description:
      'Priority handling and faster transit for time-sensitive packages. 1.5× speed, same reliability.',
  },
  {
    icon: <IconRadar />,
    title: 'Real-Time Tracking',
    description:
      'Follow every step of your parcel\u2019s journey \u2014 from booking to your doorstep \u2014 in one dashboard.',
  },
]

const steps = [
  {
    num: '01',
    title: 'Book Your Parcel',
    desc: 'Fill in the origin hub, destination, weight, and service type. The charge is calculated instantly.',
  },
  {
    num: '02',
    title: 'Track Your Shipment',
    desc: 'Your tracking ID lets you monitor every status change from booked to out-for-delivery.',
  },
  {
    num: '03',
    title: 'Receive Your Delivery',
    desc: 'Your parcel arrives at the destination. Cancel anytime before dispatch if plans change.',
  },
]

const reasons = [
  'Simple parcel booking in under a minute',
  'Transparent pricing — server-calculated, never estimated wrong',
  'Real-time delivery tracking from your dashboard',
  'Manage, filter, and cancel shipments easily',
]

export default function LandingPage() {
  return (
    <div className="landing-root">
      <LandingNav />

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section className="landing-hero" id="home">
        <div className="landing-container">
          <div className="hero-content">
            <div className="hero-text">
              <p className="hero-eyebrow">Courier Booking & Tracking</p>
              <h1 className="hero-headline">
                Your Parcels.<br />
                <span className="hero-headline-accent">Our Priority.</span>
              </h1>
              <p className="hero-lead">
                Book shipments, track deliveries, and manage every parcel from
                one simple platform. SwiftParcel makes sending packages faster,
                easier, and more reliable.
              </p>
              <div className="hero-cta-group">
                <Link to="/signup" className="btn btn--primary">
                  Book a Parcel
                </Link>
                <Link to="/login" className="btn btn--secondary">
                  Track Your Parcel
                </Link>
              </div>
            </div>
            <DeliveryIllustration />
          </div>
        </div>
      </section>

      {/* ── Services ─────────────────────────────────────────────────── */}
      <section className="landing-section" id="services">
        <div className="landing-container">
          <div className="section-header">
            <p className="eyebrow">What We Offer</p>
            <h2 className="section-title">Services built around your needs</h2>
            <p className="section-lead">
              From economy to express, every shipment is handled with the same
              standard of care.
            </p>
          </div>
          <div className="service-grid">
            {services.map(({ icon, title, description }) => (
              <div key={title} className="service-card">
                <div className="service-icon">{icon}</div>
                <h3 className="service-title">{title}</h3>
                <p className="service-desc">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── How It Works ─────────────────────────────────────────────── */}
      <section className="landing-section landing-section--alt" id="how-it-works">
        <div className="landing-container">
          <div className="section-header">
            <p className="eyebrow">How It Works</p>
            <h2 className="section-title">Three steps to your delivery</h2>
          </div>
          <div className="steps-grid">
            {steps.map(({ num, title, desc }) => (
              <div key={num} className="step-card">
                <span className="step-num">{num}</span>
                <h3 className="step-title">{title}</h3>
                <p className="step-desc">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Why SwiftParcel ─────────────────────────────────────────── */}
      <section className="landing-section" id="about">
        <div className="landing-container">
          <div className="why-layout">
            <div className="why-text">
              <p className="eyebrow">Why Choose Us</p>
              <h2 className="section-title">Designed for people who ship</h2>
              <p className="section-lead">
                SwiftParcel is built on the idea that sending a parcel should
                be as simple as a few taps — with no hidden fees and no
                guesswork on your delivery status.
              </p>
              <ul className="why-list">
                {reasons.map((r) => (
                  <li key={r} className="why-item">
                    <IconCheck />
                    <span>{r}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="why-visual">
              <div className="why-card">
                <p className="why-card-eyebrow">Estimated Charge</p>
                <p className="why-card-price">₹135</p>
                <p className="why-card-detail">2 kg · Express · Vadodara → Surat</p>
                <div className="why-card-rule" />
                <div className="why-card-row">
                  <span>Base charge</span><span>₹90</span>
                </div>
                <div className="why-card-row">
                  <span>Express surcharge</span><span>₹45</span>
                </div>
                <div className="why-card-row why-card-row--total">
                  <span>Total</span><span>₹135</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── CTA Banner ───────────────────────────────────────────────── */}
      <section className="landing-cta-band">
        <div className="landing-container">
          <div className="cta-band-inner">
            <div className="cta-band-text">
              <h2 className="cta-band-title">Ready to send your first parcel?</h2>
              <p className="cta-band-lead">
                Create your account and experience simpler parcel management.
              </p>
            </div>
            <Link to="/signup" className="btn btn--primary btn--lg">
              Get Started
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  )
}

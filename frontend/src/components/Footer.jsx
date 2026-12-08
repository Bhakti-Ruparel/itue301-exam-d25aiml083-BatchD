import { Link } from 'react-router-dom'

const CURRENT_YEAR = new Date().getFullYear()

export default function Footer() {

  return (
    <footer className="site-footer">
      <div className="landing-container">
        <div className="footer-grid">
          {/* Brand column */}
          <div className="footer-brand-col">
            <Link to="/" className="lnav-brand footer-brand" aria-label="SwiftParcel home">
              <span className="lnav-brand-mark" aria-hidden="true">SP</span>
              <span className="lnav-brand-name">SwiftParcel</span>
            </Link>
            <p className="footer-tagline">
              Book shipments and track every parcel — from one simple platform.
            </p>
          </div>

          {/* Quick links */}
          <div className="footer-col">
            <h4 className="footer-col-title">Navigate</h4>
            <nav aria-label="Footer navigation">
              <a href="#home" className="footer-link">Home</a>
              <a href="#services" className="footer-link">Services</a>
              <a href="#how-it-works" className="footer-link">How It Works</a>
              <a href="#about" className="footer-link">About</a>
            </nav>
          </div>

          {/* Account links */}
          <div className="footer-col">
            <h4 className="footer-col-title">Account</h4>
            <nav aria-label="Account navigation">
              <Link to="/login" className="footer-link">Login</Link>
              <Link to="/signup" className="footer-link">Sign Up</Link>
              <Link to="/my-parcels" className="footer-link">My Parcels</Link>
            </nav>
          </div>
        </div>

        <div className="footer-bottom">
          <p className="footer-copy">
            &copy; {CURRENT_YEAR} SwiftParcel. All rights reserved.
          </p>
          <p className="footer-copy footer-copy--muted">
            Built with React, Express.js, and MongoDB.
          </p>
        </div>
      </div>
    </footer>
  )
}

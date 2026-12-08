import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function MenuIcon({ open }) {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      {open ? (
        <path
          d="M18 6L6 18M6 6l12 12"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path d="M3 6h18M3 12h18M3 18h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

export default function LandingNav() {
  const { token, customer, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  function handleLogout() {
    logout()
    navigate('/')
  }

  const navLinks = [
    { href: '#home', label: 'Home' },
    { href: '#services', label: 'Services' },
    { href: '#how-it-works', label: 'How It Works' },
    { href: '#about', label: 'About' },
  ]

  return (
    <header className="lnav">
      <div className="lnav-inner">
        {/* Brand */}
        <Link to="/" className="lnav-brand" aria-label="SwiftParcel home">
          <span className="lnav-brand-mark" aria-hidden="true">SP</span>
          <span className="lnav-brand-name">SwiftParcel</span>
        </Link>

        {/* Desktop nav links */}
        <nav className="lnav-links" aria-label="Site navigation">
          {navLinks.map(({ href, label }) => (
            <a key={href} href={href} className="lnav-link">
              {label}
            </a>
          ))}
        </nav>

        {/* Desktop auth actions */}
        <div className="lnav-actions">
          {token ? (
            <>
              <Link to="/my-parcels" className="lnav-link">
                {customer?.name ? `Hi, ${customer.name}` : 'Dashboard'}
              </Link>
              <button
                type="button"
                className="btn btn--ghost"
                onClick={handleLogout}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="lnav-link">Login</Link>
              <Link to="/signup" className="btn btn--primary btn--sm">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Hamburger (mobile) */}
        <button
          type="button"
          className="lnav-hamburger"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
        >
          <MenuIcon open={menuOpen} />
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <div className="lnav-drawer" role="dialog" aria-label="Mobile navigation">
          {navLinks.map(({ href, label }) => (
            <a
              key={href}
              href={href}
              className="lnav-drawer-link"
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </a>
          ))}
          <div className="lnav-drawer-divider" />
          {token ? (
            <>
              <Link
                to="/my-parcels"
                className="lnav-drawer-link"
                onClick={() => setMenuOpen(false)}
              >
                Dashboard
              </Link>
              <button
                type="button"
                className="lnav-drawer-link lnav-drawer-btn"
                onClick={() => { setMenuOpen(false); handleLogout() }}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="lnav-drawer-link"
                onClick={() => setMenuOpen(false)}
              >
                Login
              </Link>
              <Link
                to="/signup"
                className="lnav-drawer-link lnav-drawer-link--accent"
                onClick={() => setMenuOpen(false)}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  )
}

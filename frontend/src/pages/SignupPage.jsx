import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function EyeIcon({ open }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      {open ? (
        <>
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
        </>
      ) : (
        <>
          <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M1 1l22 22" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
    </svg>
  )
}

function validate({ name, email, password, phone }) {
  const errors = {}

  if (!name.trim()) {
    errors.name = 'Full name is required.'
  }

  if (!email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 6) {
    errors.password = 'Password must be at least 6 characters.'
  }

  if (phone.trim() && !/^\d{7,15}$/.test(phone.trim())) {
    errors.phone = 'Enter a valid phone number (digits only, 7–15 digits).'
  }

  return errors
}

function SignupPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', email: '', password: '', phone: '' })
  const [fieldErrors, setFieldErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [serverError, setServerError] = useState('')
  const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

  function updateField(e) {
    const { name, value } = e.target
    setForm((f) => ({ ...f, [name]: value }))
    // Clear the per-field error on change
    setFieldErrors((fe) => ({ ...fe, [name]: '' }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setServerError('')

    const errors = validate(form)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    if (!apiBaseUrl) {
      setServerError('The registration service is not configured. Set VITE_API_URL.')
      return
    }

    setIsLoading(true)

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      }
      if (form.phone.trim()) payload.phone = form.phone.trim()

      const response = await fetch(`${apiBaseUrl}/api/v1/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })

      let responseData
      try {
        responseData = await response.json()
      } catch {
        setServerError('The registration service returned an invalid response.')
        return
      }

      if (!response.ok) {
        setServerError(
          typeof responseData?.message === 'string'
            ? responseData.message
            : 'Registration failed. Please try again.',
        )
        return
      }

      // After registration, log the user in automatically.
      // The register endpoint returns { customer } but no token.
      // We perform a follow-up login to get the token.
      const loginResponse = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      })

      let loginData
      try {
        loginData = await loginResponse.json()
      } catch {
        // Registration succeeded even if auto-login fails — just redirect to login.
        navigate('/login', { replace: true })
        return
      }

      if (loginResponse.ok && loginData.token && loginData.customer) {
        login({ customer: loginData.customer, token: loginData.token })
        navigate('/my-parcels', { replace: true })
      } else {
        // Registration succeeded, but auto-login failed for some reason.
        navigate('/login', { replace: true })
      }
    } catch {
      setServerError('Unable to reach the registration service. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="auth-page">
      {/* Left branding panel */}
      <div className="auth-brand-panel auth-brand-panel--signup">
        <Link to="/" className="auth-back-link" aria-label="Back to home">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          Back to home
        </Link>
        <div className="auth-brand-content">
          <div className="auth-brand-mark">SP</div>
          <h1 className="auth-brand-headline">
            Start shipping<br />in minutes.
          </h1>
          <p className="auth-brand-sub">
            Create your free SwiftParcel account and book your first parcel today.
          </p>
        </div>
        <div className="auth-brand-features">
          {[
            'Free to register — no credit card',
            'Instant tracking ID on booking',
            'Standard and Express delivery',
            'Cancel any booked parcel anytime',
          ].map((f) => (
            <div key={f} className="auth-brand-feature">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <circle cx="12" cy="12" r="10" fill="rgba(255,255,255,0.15)" />
                <path d="M7 12l3.5 3.5L17 9" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              <span>{f}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right form panel */}
      <div className="auth-form-panel">
        <div className="auth-form-box">
          <div className="auth-form-header">
            <h2 className="auth-form-title">Create your account</h2>
            <p className="auth-form-sub">Join SwiftParcel and start sending today.</p>
          </div>

          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            {/* Full name */}
            <div className="auth-field">
              <label htmlFor="signup-name" className="auth-label">
                Full name <span className="auth-required" aria-hidden="true">*</span>
              </label>
              <input
                id="signup-name"
                name="name"
                type="text"
                className={`auth-input ${fieldErrors.name ? 'auth-input--error' : ''}`}
                value={form.name}
                onChange={updateField}
                placeholder="Bhakti Patel"
                autoComplete="name"
                required
              />
              {fieldErrors.name && (
                <p className="auth-field-error" role="alert">{fieldErrors.name}</p>
              )}
            </div>

            {/* Email */}
            <div className="auth-field">
              <label htmlFor="signup-email" className="auth-label">
                Email address <span className="auth-required" aria-hidden="true">*</span>
              </label>
              <input
                id="signup-email"
                name="email"
                type="email"
                className={`auth-input ${fieldErrors.email ? 'auth-input--error' : ''}`}
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                autoComplete="email"
                required
              />
              {fieldErrors.email && (
                <p className="auth-field-error" role="alert">{fieldErrors.email}</p>
              )}
            </div>

            {/* Password */}
            <div className="auth-field">
              <label htmlFor="signup-password" className="auth-label">
                Password <span className="auth-required" aria-hidden="true">*</span>
              </label>
              <div className="auth-input-wrap">
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  className={`auth-input auth-input--padded ${fieldErrors.password ? 'auth-input--error' : ''}`}
                  value={form.password}
                  onChange={updateField}
                  placeholder="At least 6 characters"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  className="auth-eye-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  onClick={() => setShowPassword((v) => !v)}
                >
                  <EyeIcon open={showPassword} />
                </button>
              </div>
              {fieldErrors.password && (
                <p className="auth-field-error" role="alert">{fieldErrors.password}</p>
              )}
            </div>

            {/* Phone */}
            <div className="auth-field">
              <label htmlFor="signup-phone" className="auth-label">
                Phone number{' '}
                <span className="auth-label-optional">(optional)</span>
              </label>
              <input
                id="signup-phone"
                name="phone"
                type="tel"
                className={`auth-input ${fieldErrors.phone ? 'auth-input--error' : ''}`}
                value={form.phone}
                onChange={updateField}
                placeholder="9876543210"
                autoComplete="tel"
              />
              {fieldErrors.phone && (
                <p className="auth-field-error" role="alert">{fieldErrors.phone}</p>
              )}
            </div>

            {serverError && (
              <div className="auth-error" role="alert">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="1.8" />
                  <path d="M12 8v4M12 16h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
                {serverError}
              </div>
            )}

            <button
              type="submit"
              className="auth-submit"
              disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="auth-spinner" aria-hidden="true" />
                  Creating account…
                </>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <Link to="/login" className="auth-switch-link">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default SignupPage

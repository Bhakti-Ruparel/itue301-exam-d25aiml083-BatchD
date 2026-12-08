import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Enter your email and password.')
      return
    }

    if (!apiBaseUrl) {
      setError('The login service is not configured. Set VITE_API_URL to continue.')
      return
    }

    setIsLoading(true)

    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password }),
      })

      let responseData

      try {
        responseData = await response.json()
      } catch {
        setError('The login service returned an invalid response.')
        return
      }

      if (!responseData || typeof responseData !== 'object') {
        setError('The login service returned an invalid response.')
        return
      }

      if (!response.ok) {
        setError(
          typeof responseData.message === 'string'
            ? responseData.message
            : 'Unable to sign in. Check your email and password.',
        )
        return
      }

      if (!responseData.token || !responseData.customer) {
        setError('The login service returned an invalid response.')
        return
      }

      login({
        customer: responseData.customer,
        token: responseData.token,
      })
      navigate('/my-parcels', { replace: true })
    } catch {
      setError('Unable to reach the login service. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <section className="login-layout">
      <div className="login-copy">
        <p className="eyebrow">SwiftParcel customer portal</p>
        <h1>Every parcel, one step closer.</h1>
        <p className="lead">
          Sign in to book a delivery and keep track of every update along the
          way.
        </p>
      </div>
      <div className="panel login-panel">
        <span className="panel-icon" aria-hidden="true">
          SP
        </span>
        <h2>Welcome back</h2>
        <p className="muted">
          Sign in with your SwiftParcel customer account.
        </p>
        <form className="login-form" onSubmit={handleSubmit}>
          <label>
            Email
            <input
              type="email"
              name="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              autoComplete="username"
              required
            />
          </label>
          <label>
            Password
            <input
              type="password"
              name="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          {error && (
            <p className="login-error" role="alert">
              {error}
            </p>
          )}
          <button
            className="login-submit"
            type="submit"
            disabled={isLoading}
            aria-busy={isLoading}
          >
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      </div>
    </section>
  )
}

export default LoginPage

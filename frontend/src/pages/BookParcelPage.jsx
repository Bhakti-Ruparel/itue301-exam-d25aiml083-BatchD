import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')

function BookParcelPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({
    originHubId: '',
    destinationCity: '',
    weightKg: '',
    serviceType: 'standard',
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [trackingId, setTrackingId] = useState('')

  const weightKg = Number(form.weightKg)
  const estimate =
    weightKg > 0
      ? Math.round(
          (50 + 20 * weightKg) * (form.serviceType === 'express' ? 1.5 : 1),
        )
      : 0

  function updateField(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setError('')
    setTrackingId('')

    if (!apiBaseUrl) {
      setError('The parcel service is not configured. Set VITE_API_URL to continue.')
      return
    }

    setIsSubmitting(true)

    try {
      const response = await fetch(`${apiBaseUrl}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originHubId: form.originHubId,
          destinationCity: form.destinationCity,
          weightKg: Number(form.weightKg),
          serviceType: form.serviceType,
        }),
      })

      if (response.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      let responseData

      try {
        responseData = await response.json()
      } catch {
        setError('The parcel service returned an invalid response.')
        return
      }

      if (!response.ok) {
        setError(
          typeof responseData?.message === 'string'
            ? responseData.message
            : 'Unable to book your parcel. Please try again.',
        )
        return
      }

      const createdParcel = responseData?.parcel ?? responseData

      if (typeof createdParcel?.trackingId !== 'string') {
        setError('The parcel service did not return a tracking ID.')
        return
      }

      setTrackingId(createdParcel.trackingId)
    } catch {
      setError('Unable to reach the parcel service. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="content-layout">
      <div className="page-intro">
        <p className="eyebrow">New shipment</p>
        <h1>Book a parcel</h1>
        <p className="lead">
          Share the parcel details to see your estimated delivery charge.
        </p>
      </div>

      <form className="panel booking-form" onSubmit={handleSubmit}>
        <label>
          Origin hub ID
          <input
            name="originHubId"
            type="text"
            value={form.originHubId}
            onChange={updateField}
            placeholder="Enter the origin hub ID"
            required
          />
        </label>

        <label>
          Destination city
          <input
            name="destinationCity"
            type="text"
            value={form.destinationCity}
            onChange={updateField}
            placeholder="e.g. Ahmedabad"
            required
          />
        </label>

        <div className="form-row">
          <label>
            Weight (kg)
            <input
              name="weightKg"
              type="number"
              min="0.1"
              max="30"
              step="0.1"
              value={form.weightKg}
              onChange={updateField}
              placeholder="0.0"
              required
            />
          </label>

          <label>
            Service type
            <select
              name="serviceType"
              value={form.serviceType}
              onChange={updateField}
            >
              <option value="standard">Standard</option>
              <option value="express">Express</option>
            </select>
          </label>
        </div>

        <p className="estimate" aria-live="polite">
          <span>Estimated charge</span>
          <strong>₹{estimate}</strong>
        </p>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        {trackingId && (
          <p className="success-message" role="status">
            Parcel booked. Tracking ID: <strong>{trackingId}</strong>
          </p>
        )}

        <button
          className="booking-submit"
          type="submit"
          disabled={isSubmitting}
          aria-busy={isSubmitting}
        >
          {isSubmitting ? 'Booking...' : 'Book Parcel'}
        </button>
      </form>
    </section>
  )
}

export default BookParcelPage

import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ParcelCard from '../components/ParcelCard.jsx'
import { useAuth } from '../context/useAuth.js'

const parcelStatuses = [
  'booked',
  'in-transit',
  'out-for-delivery',
  'delivered',
  'cancelled',
]
const apiBaseUrl = import.meta.env.VITE_API_URL?.replace(/\/+$/, '')
const loadErrorMessage = 'Unable to load your parcels. Please try again.'

function MyParcelsPage() {
  const { token, logout } = useAuth()
  const navigate = useNavigate()
  const [parcels, setParcels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function loadParcels() {
      setLoading(true)
      setError('')

      try {
        if (!apiBaseUrl) {
          throw new Error('VITE_API_URL is not configured.')
        }

        const response = await fetch(`${apiBaseUrl}/api/v1/parcels/my`, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        })

        if (response.status === 401) {
          logout()
          navigate('/', { replace: true })
          return
        }

        if (!response.ok) {
          throw new Error(`Parcel request failed with status ${response.status}.`)
        }

        const responseData = await response.json()
        const parcelList = Array.isArray(responseData)
          ? responseData
          : responseData?.parcels

        if (!Array.isArray(parcelList)) {
          throw new Error('The parcel service returned an invalid response.')
        }

        setParcels(parcelList)
      } catch (requestError) {
        if (requestError.name !== 'AbortError') {
          setError(loadErrorMessage)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadParcels()

    return () => controller.abort()
  }, [token, logout, navigate])

  async function cancelParcel(trackingId) {
    const parcelToCancel = parcels.find(
      (parcel) => parcel.trackingId === trackingId,
    )

    setActionError('')

    if (!parcelToCancel?._id) {
      setActionError('Unable to identify this parcel for cancellation.')
      return
    }

    if (!apiBaseUrl) {
      setActionError('The parcel service is not configured.')
      return
    }

    try {
      const response = await fetch(
        `${apiBaseUrl}/api/v1/parcels/${encodeURIComponent(parcelToCancel._id)}/cancel`,
        {
          method: 'PATCH',
          headers: { Authorization: `Bearer ${token}` },
        },
      )

      if (response.status === 401) {
        logout()
        navigate('/', { replace: true })
        return
      }

      let responseData

      try {
        responseData = await response.json()
      } catch {
        throw new Error('The parcel service returned an invalid response.')
      }

      if (!response.ok) {
        throw new Error(
          typeof responseData?.message === 'string'
            ? responseData.message
            : 'Unable to cancel this parcel. Please try again.',
        )
      }

      const updatedParcel = responseData?.parcel ?? responseData

      if (
        !updatedParcel ||
        typeof updatedParcel !== 'object' ||
        typeof updatedParcel.status !== 'string'
      ) {
        throw new Error('The parcel service returned an invalid response.')
      }

      setParcels((currentParcels) =>
        currentParcels.map((parcel) =>
          parcel._id === parcelToCancel._id
            ? { ...parcel, ...updatedParcel }
            : parcel,
        ),
      )
    } catch (requestError) {
      setActionError(
        requestError.message || 'Unable to cancel this parcel. Please try again.',
      )
    }
  }

  const filteredParcels =
    statusFilter === 'All'
      ? parcels
      : parcels.filter((parcel) => parcel.status === statusFilter)

  return (
    <section className="content-layout">
      <div className="page-intro">
        <p className="eyebrow">Your deliveries</p>
        <h1>My parcels</h1>
        <p className="lead">Review and manage your booked deliveries.</p>
      </div>

      <div className="parcel-toolbar">
        <label>
          Filter by status
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All</option>
            {parcelStatuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
      </div>

      {loading && (
        <p className="muted" role="status">
          Loading your parcels...
        </p>
      )}

      {!loading && error && (
        <p className="login-error" role="alert">
          {loadErrorMessage}
        </p>
      )}

      {!loading && !error && actionError && (
        <p className="login-error" role="alert">
          {actionError}
        </p>
      )}

      {!loading && !error && (
        <div className="parcel-grid">
          {filteredParcels.length > 0 ? (
            filteredParcels.map((parcel) => (
              <ParcelCard
                key={parcel._id ?? parcel.trackingId}
                trackingId={parcel.trackingId}
                destinationCity={parcel.destinationCity}
                weightKg={parcel.weightKg}
                serviceType={parcel.serviceType}
                status={parcel.status}
                charge={parcel.charge}
                onCancel={cancelParcel}
              />
            ))
          ) : (
            <p className="muted">
              {statusFilter === 'All'
                ? 'No parcels found.'
                : `No parcels with status "${statusFilter}".`}
            </p>
          )}
        </div>
      )}
    </section>
  )
}

export default MyParcelsPage

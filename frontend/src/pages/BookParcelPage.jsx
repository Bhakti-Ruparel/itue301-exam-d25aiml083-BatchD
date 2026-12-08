import { useState } from 'react'

function BookParcelPage() {
  const [form, setForm] = useState({
    originHubId: '',
    destinationCity: '',
    weightKg: '',
    serviceType: 'standard',
  })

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

  return (
    <section className="content-layout">
      <div className="page-intro">
        <p className="eyebrow">New shipment</p>
        <h1>Book a parcel</h1>
        <p className="lead">
          Share the parcel details to see your estimated delivery charge.
        </p>
      </div>

      <form className="panel booking-form" onSubmit={(event) => event.preventDefault()}>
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
      </form>
    </section>
  )
}

export default BookParcelPage

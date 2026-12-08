function LoginPage() {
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
          Your customer sign-in will use the SwiftParcel authentication API.
        </p>
      </div>
    </section>
  )
}

export default LoginPage

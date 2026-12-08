import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth.js'

function NavBar() {
  const { customer, token, role, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/')
  }

  return (
    <header className="site-header">
      <Link className="brand" to="/" aria-label="SwiftParcel home">
        <span className="brand-mark" aria-hidden="true">
          S
        </span>
        <span>SwiftParcel</span>
      </Link>

      <nav className="main-nav" aria-label="Main navigation">
        {token ? (
          <>
            <Link to="/book">Book a parcel</Link>
            <Link to="/my-parcels">My parcels</Link>
            {role === 'agent' && <Link to="/agent">Agent panel</Link>}
            <span className="nav-greeting">
              {customer?.name ? `Hi, ${customer.name}` : 'Signed in'}
            </span>
            <button className="text-button" type="button" onClick={handleLogout}>
              Log out
            </button>
          </>
        ) : (
          <Link to="/">Log in</Link>
        )}
      </nav>
    </header>
  )
}

export default NavBar

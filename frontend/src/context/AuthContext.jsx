import { useState } from 'react'
import { AuthContext } from './authContext.js'

export function AuthProvider({ children }) {
  const [customer, setCustomer] = useState(null)
  const [token, setToken] = useState(null)
  const [role, setRole] = useState(null)

  function login({ customer: signedInCustomer, token: accessToken }) {
    setCustomer(signedInCustomer)
    setToken(accessToken)
    setRole(signedInCustomer?.role ?? null)
  }

  function logout() {
    setCustomer(null)
    setToken(null)
    setRole(null)
  }

  return (
    <AuthContext.Provider value={{ customer, token, role, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import NavBar from './components/NavBar.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import BookParcelPage from './pages/BookParcelPage.jsx'
import LandingPage from './pages/LandingPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import MyParcelsPage from './pages/MyParcelsPage.jsx'
import SignupPage from './pages/SignupPage.jsx'

const AgentPanel = lazy(() => import('./pages/AgentPanel.jsx'))

function App() {
  return (
    <Routes>
      {/* Public pages — these have their own full-page layout (LandingNav + Footer) */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />

      {/* Authenticated pages — wrapped with the app NavBar */}
      <Route
        path="/book"
        element={
          <ProtectedRoute>
            <>
              <NavBar />
              <main className="page-shell">
                <BookParcelPage />
              </main>
            </>
          </ProtectedRoute>
        }
      />
      <Route
        path="/my-parcels"
        element={
          <ProtectedRoute>
            <>
              <NavBar />
              <main className="page-shell">
                <MyParcelsPage />
              </main>
            </>
          </ProtectedRoute>
        }
      />
      <Route
        path="/agent"
        element={
          <ProtectedRoute allowedRoles={['agent']}>
            <>
              <NavBar />
              <main className="page-shell">
                <Suspense
                  fallback={
                    <p className="muted" role="status">
                      Loading agent tools...
                    </p>
                  }
                >
                  <AgentPanel />
                </Suspense>
              </main>
            </>
          </ProtectedRoute>
        }
      />

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App

import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import AppShell from './components/AppShell.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ItemsProvider } from './context/ItemsContext.jsx'
import { NotificationsProvider } from './context/NotificationsContext.jsx'
import { SavedFeaturesProvider } from './context/SavedFeaturesProvider.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

const AuthPage = lazy(() => import('./pages/AuthPage.jsx'))
const BrowsePage = lazy(() => import('./pages/BrowsePage.jsx'))
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'))
const HomePage = lazy(() => import('./pages/HomePage.jsx'))
const ItemDetailsPage = lazy(() => import('./pages/ItemDetailsPage.jsx'))
const MessagesPage = lazy(() => import('./pages/MessagesPage.jsx'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'))
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'))
const ReportPage = lazy(() => import('./pages/ReportPage.jsx'))

function RouteLoading() {
  return (
    <section className="route-loading" role="status">
      <span className="route-loading-spinner" aria-hidden="true" />
      <span>Loading page…</span>
    </section>
  )
}

function App() {
  return (
    <ToastProvider>
      <ThemeProvider>
        <AuthProvider>
          <SavedFeaturesProvider>
            <NotificationsProvider>
              <ItemsProvider>
                <BrowserRouter>
                  <AppShell>
                    <Suspense fallback={<RouteLoading />}>
                      <Routes>
                        <Route path="/" element={<HomePage />} />
                        <Route path="/browse" element={<BrowsePage />} />
                        <Route path="/item/:itemId" element={<ItemDetailsPage />} />
                        <Route path="/auth" element={<AuthPage />} />
                        <Route path="/report" element={<ProtectedRoute><ReportPage /></ProtectedRoute>} />
                        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
                        <Route path="/messages" element={<ProtectedRoute><MessagesPage /></ProtectedRoute>} />
                        <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
                        <Route path="*" element={<NotFoundPage />} />
                      </Routes>
                    </Suspense>
                  </AppShell>
                </BrowserRouter>
              </ItemsProvider>
            </NotificationsProvider>
          </SavedFeaturesProvider>
        </AuthProvider>
      </ThemeProvider>
    </ToastProvider>
  )
}

export default App

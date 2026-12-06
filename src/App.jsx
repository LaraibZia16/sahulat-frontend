import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import { ProtectedRoute } from './routes/ProtectedRoute.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { AboutPage } from './pages/AboutPage.jsx';
import { ServicesPage } from './pages/ServicesPage.jsx';
import { ContactPage } from './pages/ContactPage.jsx';
import { FaqPage } from './pages/FaqPage.jsx';
import { AuthPage } from './pages/AuthPage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage.jsx';
import { ProfilePage } from './pages/ProfilePage.jsx';
import { CustomerDashboardPage } from './pages/CustomerDashboardPage.jsx';
import { ServiceDetailPage } from './pages/ServiceDetailPage.jsx';
import { BookServicePage } from './pages/BookServicePage.jsx';
import { MyBookingsPage } from './pages/MyBookingsPage.jsx';
import { BookingDetailPage } from './pages/BookingDetailPage.jsx';
import { WalletPage } from './pages/WalletPage.jsx';
import { ReceiptPage } from './pages/ReceiptPage.jsx';
import { PublicTrackPage } from './pages/PublicTrackPage.jsx';
import { ProviderDashboardPage } from './pages/ProviderDashboardPage.jsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.jsx';

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <SocketProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Website Routes (Never force-redirect visitors to /auth) */}
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route path="/auth" element={<AuthPage />} />
              <Route path="/forgot-password" element={<AuthPage defaultMode="forgot" />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/track/:trackingNumber" element={<PublicTrackPage />} />

              {/* Shared Authenticated Profile & Account Settings */}
              <Route
                path="/profile"
                element={
                  <ProtectedRoute allowedRoles={['Customer', 'Provider', 'Admin']}>
                    <ProfilePage />
                  </ProtectedRoute>
                }
              />

              {/* Customer Routes */}
              <Route
                path="/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <CustomerDashboardPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/services/:serviceId"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <ServiceDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/book/:serviceId/:providerId"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <BookServicePage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings/:id"
                element={
                  <ProtectedRoute allowedRoles={['Customer', 'Admin']}>
                    <BookingDetailPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/wallet"
                element={
                  <ProtectedRoute allowedRoles={['Customer']}>
                    <WalletPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/receipts/:bookingId"
                element={
                  <ProtectedRoute allowedRoles={['Customer', 'Provider', 'Admin']}>
                    <ReceiptPage />
                  </ProtectedRoute>
                }
              />

              {/* Provider Routes */}
              <Route
                path="/provider/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Provider']}>
                    <ProviderDashboardPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['Admin']}>
                    <AdminDashboardPage />
                  </ProtectedRoute>
                }
              />

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </SocketProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

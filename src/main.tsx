import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { VerifiedUserGuard } from './components/guards/VerifiedUserGuard';
import { OwnerOnlyGuard } from './components/guards/OwnerOnlyGuard';
import WelcomeGatePage from './pages/WelcomeGatePage';
import DashboardPage from './pages/DashboardPage';
import AppDetailPage from './pages/AppDetailPage';
import ProfilePage from './pages/ProfilePage';
import DeveloperPanelPage from './pages/DeveloperPanelPage';
import AdminPanelPage from './pages/AdminPanelPage';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Halaman Pembuka & Login/Register Wajib Verifikasi Email */}
          <Route path="/" element={<WelcomeGatePage />} />

          {/* Rute Terkunci: Wajib Login + Email Terverifikasi */}
          <Route
            path="/dashboard"
            element={
              <VerifiedUserGuard>
                <DashboardPage />
              </VerifiedUserGuard>
            }
          />
          <Route
            path="/app/:slug"
            element={
              <VerifiedUserGuard>
                <AppDetailPage />
              </VerifiedUserGuard>
            }
          />
          <Route
            path="/profile"
            element={
              <VerifiedUserGuard>
                <ProfilePage />
              </VerifiedUserGuard>
            }
          />
          <Route
            path="/developer"
            element={
              <VerifiedUserGuard>
                <DeveloperPanelPage />
              </VerifiedUserGuard>
            }
          />

          {/* Rute Tersembunyi Owner: Hanya diakses lewat URL langsung & dicek ke DB */}
          <Route
            path="/adminpanel"
            element={
              <OwnerOnlyGuard>
                <AdminPanelPage />
              </OwnerOnlyGuard>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>
);

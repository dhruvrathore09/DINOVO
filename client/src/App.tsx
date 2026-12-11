import type { ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { DashboardLayout } from './layouts/DashboardLayout';
import { DashboardOverviewPage } from './pages/dashboard/DashboardOverviewPage';
import { CategoriesPage } from './pages/dashboard/CategoriesPage';
import { MenuPage } from './pages/dashboard/MenuPage';
import { TablesPage } from './pages/dashboard/TablesPage';
import { CustomersPage } from './pages/dashboard/CustomersPage';
import { ReviewsPage } from './pages/dashboard/ReviewsPage';
import { AnalyticsPage } from './pages/dashboard/AnalyticsPage';
import { StaffPage } from './pages/dashboard/StaffPage';
import { SettingsPage } from './pages/dashboard/SettingsPage';
import { PlaceholderModulePage } from './pages/dashboard/PlaceholderModulePage';
import { CustomerMenuPage } from './pages/customer/CustomerMenuPage';

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { owner, loading } = useAuth();
  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-sm"
        style={{ backgroundColor: 'var(--dinovo-surface)', color: 'var(--dinovo-slate-blue)' }}
      >
        Verifying session...
      </div>
    );
  }
  if (!owner) {
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

function PublicOnlyAuthRoute({ children }: { children: ReactNode }) {
  const { owner, loading } = useAuth();
  if (loading) {
    return (
      <div
        className="min-h-screen flex items-center justify-center text-sm"
        style={{ backgroundColor: 'var(--dinovo-surface)', color: 'var(--dinovo-slate-blue)' }}
      >
        Loading...
      </div>
    );
  }
  if (owner) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/menu/:slug" element={<CustomerMenuPage />} />

          <Route
            path="/login"
            element={
              <PublicOnlyAuthRoute>
                <LoginPage />
              </PublicOnlyAuthRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyAuthRoute>
                <RegisterPage />
              </PublicOnlyAuthRoute>
            }
          />

          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardOverviewPage />} />
            <Route path="menu" element={<MenuPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="tables" element={<TablesPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="reviews" element={<ReviewsPage />} />
            <Route path="analytics" element={<AnalyticsPage />} />
            <Route path="staff" element={<StaffPage />} />
            <Route path="settings" element={<SettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;

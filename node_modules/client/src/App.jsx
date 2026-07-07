import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/pages/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './components/pages/auth/LoginPage';
import RegisterPage from './components/pages/auth/RegisterPage';
import ForgotPasswordPage from './components/pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './components/pages/auth/ResetPasswordPage';
import AdminDashboard from './components/pages/dashboard/AdminDashboard';
import EmployeeDashboard from './components/pages/dashboard/EmployeeDashboard';
import EmployeesPage from './components/pages/employee/EmployeesPage';
import AttendancePage from './components/pages/attendance/AttendancePage';
import LeavesPage from './components/pages/leaves/LeavesPage';
import SalaryPage from './components/pages/salary/SalaryPage';
import ProfilePage from './components/pages/profile/ProfilePage';
import AdminProfilePage from './components/pages/profile/AdminProfilePage';
import DocumentsPage from './components/pages/documents/DocumentsPage';
import AdminDocumentsPage from './components/pages/documents/AdminDocumentsPage';
import SettingsPage from './components/pages/settings/SettingsPage';
import { getHomePath, isAuthenticated, getStoredUser } from './services/auth';
import { NotificationProvider } from './services/notificationService.jsx';


function HomeRedirect() {
  return <Navigate to={isAuthenticated() ? getHomePath() : '/login'} replace />;
}

function PublicRoute({ children }) {
  return isAuthenticated() ? <Navigate to={getHomePath()} replace /> : children;
}

function ProfileTab() {
  const user = getStoredUser();
  return user?.role === 'admin' ? <AdminProfilePage /> : <ProfilePage />;
}

function DocumentsRoute() {
  const user = getStoredUser();
  return user?.role === 'admin' ? <AdminDocumentsPage /> : <DocumentsPage />;
}

function App() {
  return (
    <NotificationProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          
          {/* Admin-only routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route element={<Layout />}>
              <Route path="/admin" element={<AdminDashboard />} />
              <Route path="/employees" element={<EmployeesPage />} />
            </Route>
          </Route>

          {/* Employee-only routes */}
          <Route element={<ProtectedRoute allowedRoles={['employee']} />}>
            <Route element={<Layout />}>
              <Route path="/employee" element={<EmployeeDashboard />} />
            </Route>
          </Route>

          {/* Shared routes for both admin and employee roles */}
          <Route element={<ProtectedRoute allowedRoles={['admin', 'employee']} />}>
            <Route element={<Layout />}>
              <Route path="/attendance" element={<AttendancePage />} />
              <Route path="/leaves" element={<LeavesPage />} />
              <Route path="/salary" element={<SalaryPage />} />
              <Route path="/documents" element={<DocumentsRoute />} />
              <Route path="/settings" element={<SettingsPage />}>
                <Route index element={<Navigate to="profile" replace />} />
                <Route path="profile" element={<ProfileTab />} />
              </Route>
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </NotificationProvider>
  );
}

export default App;

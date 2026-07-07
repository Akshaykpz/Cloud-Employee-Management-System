import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import api from '../../services/api';
import { clearSession, getStoredUser } from '../../services/auth';
import { useNotifications } from '../../services/notificationService.jsx';
import AdminLayout from './AdminLayout';
import EmployeeLayout from './EmployeeLayout';

const getNavItems = (role) => [
  { to: role === 'admin' ? '/admin' : '/employee', label: 'Dashboard', roles: ['admin', 'employee'] },
  { to: '/employees', label: 'Employees', roles: ['admin'] },
  { to: '/attendance', label: 'Attendance', roles: ['admin', 'employee'] },
  { to: '/leaves', label: 'Leaves', roles: ['admin', 'employee'] },
  { to: '/salary', label: 'Salary', roles: ['admin', 'employee'] },
  { to: '/documents', label: 'Documents', roles: ['admin', 'employee'] },
  { to: '/settings', label: 'Settings', roles: ['admin', 'employee'] }
];

function LogoutConfirmDialog({ open, loading, onCancel, onConfirm }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 px-4">
      <div
        className="w-full max-w-sm rounded-lg border border-slate-200 bg-white p-5 shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-labelledby="logout-dialog-title"
      >
        <div className="flex items-start gap-4">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-600">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <path d="m16 17 5-5-5-5" />
              <path d="M21 12H9" />
            </svg>
          </div>
          <div>
            <h2 id="logout-dialog-title" className="text-lg font-semibold text-slate-950">
              Do you want to exit?
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              You will be logged out and returned to the login page.
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            onClick={onCancel}
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type="button"
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-70"
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? 'Logging out...' : 'Logout'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Layout() {
  const navigate = useNavigate();
  const user = getStoredUser();
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const navItems = getNavItems(user?.role).filter((item) => item.roles.includes(user?.role));

  const { reset: resetNotifications } = useNotifications();

  const requestLogout = () => {
    setShowLogoutDialog(true);
  };

  const cancelLogout = () => {
    if (!isLoggingOut) {
      setShowLogoutDialog(false);
    }
  };

  const confirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await api.post('/auth/logout');
    } catch {
      // The local session still needs to be cleared if the token is already invalid.
    } finally {
      // Tear down SSE and clear notification state before clearing storage
      resetNotifications();
      clearSession();
      navigate('/login', { replace: true });
    }
  };

  if (user?.role === 'admin') {
    return (
      <>
        <AdminLayout user={user} onLogout={requestLogout} />
        <LogoutConfirmDialog
          open={showLogoutDialog}
          loading={isLoggingOut}
          onCancel={cancelLogout}
          onConfirm={confirmLogout}
        />
      </>
    );
  }

  if (user?.role === 'employee') {
    return (
      <>
        <EmployeeLayout user={user} onLogout={requestLogout} />
        <LogoutConfirmDialog
          open={showLogoutDialog}
          loading={isLoggingOut}
          onCancel={cancelLogout}
          onConfirm={confirmLogout}
        />
      </>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-slate-50">
        <nav className="bg-slate-900 text-white px-6 py-4 shadow-lg">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-semibold">Cloud Employee Portal</h1>
              <p className="text-sm text-slate-400">Employee Management System</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex flex-wrap gap-2">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `rounded px-3 py-2 text-sm transition ${isActive ? 'bg-sky-600' : 'hover:bg-slate-800'}`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </div>
              <div className="flex items-center gap-3 border-l border-slate-700 pl-3">
                <span className="text-sm text-slate-300">{user?.name || user?.email}</span>
                <button
                  type="button"
                  className="rounded bg-rose-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-rose-700"
                  onClick={requestLogout}
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </nav>
        <main className="mx-auto max-w-7xl px-6 py-8">
          <Outlet />
        </main>
      </div>
      <LogoutConfirmDialog
        open={showLogoutDialog}
        loading={isLoggingOut}
        onCancel={cancelLogout}
        onConfirm={confirmLogout}
      />
    </>
  );
}

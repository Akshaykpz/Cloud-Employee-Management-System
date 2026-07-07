import { Link, NavLink, Outlet } from 'react-router-dom';
import NotificationBell from '../NotificationBell';

const sideNavItems = [
  { to: '/employee', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/attendance', label: 'Calendar', icon: 'calendar' },
  { to: '/leaves', label: 'Leave', icon: 'recruit' },
  { to: '/salary', label: 'Salary', icon: 'message' },
  { to: '/documents', label: 'Documents', icon: 'folder' },
  { to: '/settings', label: 'Settings', icon: 'settings' }
];

function Icon({ name, className = 'h-5 w-5' }) {
  const common = {
    className,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true
  };

  const paths = {
    dashboard: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M8 14a4 4 0 0 1 8 0" />
        <path d="M12 10v4" />
      </>
    ),
    building: (
      <>
        <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18" />
        <path d="M6 12H4a2 2 0 0 0-2 2v8" />
        <path d="M18 9h2a2 2 0 0 1 2 2v11" />
        <path d="M10 6h4" />
        <path d="M10 10h4" />
        <path d="M10 14h4" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06A2 2 0 1 1 7.03 3.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.16.39.39.73.7 1 .31.27.7.4 1.11.4H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15Z" />
      </>
    ),
    folder: (
      <>
        <path d="M3 7h6l2 2h10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        <path d="M3 7V5a2 2 0 0 1 2-2h4l2 4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="3" />
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <path d="M3 10h18" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" />
        <path d="M3 13h18" />
      </>
    ),
    recruit: (
      <>
        <circle cx="9" cy="8" r="4" />
        <path d="M2 21a7 7 0 0 1 14 0" />
        <path d="M19 8v6" />
        <path d="M16 11h6" />
      </>
    ),
    message: (
      <>
        <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4Z" />
        <path d="M8 9h8" />
        <path d="M8 13h5" />
      </>
    ),
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.5-3.5" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5" />
        <path d="M21 12H9" />
      </>
    )
  };

  return <svg {...common}>{paths[name]}</svg>;
}

export default function EmployeeLayout({ onLogout }) {
  return (
    <div className="min-h-screen bg-[#f7f8fb] text-slate-950">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-16 border-r border-slate-200 bg-white lg:flex lg:flex-col lg:items-center">
        <Link to="/employee" className="grid h-16 w-full place-items-center border-b border-slate-100" aria-label="LexCorp home">
          <span className="grid h-9 w-9 place-items-center rounded-xl border-2 border-emerald-400 text-emerald-500">
            <span className="h-4 w-4 rotate-45 border-l-4 border-t-4 border-current" />
          </span>
        </Link>
        <nav className="flex w-full flex-1 flex-col items-center gap-2 py-5">
          {sideNavItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex w-full flex-col items-center gap-1 px-2 py-2 text-[10px] font-medium transition ${
                  isActive ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span
                    className={`grid h-9 w-9 place-items-center rounded-xl border ${
                      isActive ? 'border-blue-100 bg-blue-50' : 'border-transparent bg-transparent'
                    }`}
                  >
                    <Icon name={item.icon} className="h-4 w-4" />
                  </span>
                  <span>{item.label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </aside>

      <div className="lg:pl-16">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
          <div className="flex min-h-16 flex-wrap items-center justify-between gap-4 px-4 lg:px-6">
            <Link to="/employee" className="text-base font-bold text-[#111a55]">
              Employees Portal
            </Link>

            <div className="flex flex-1 items-center justify-end gap-3">
              <label className="relative hidden w-full max-w-xs md:block">
                <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className="h-10 w-full rounded-lg border border-slate-100 bg-slate-50 pl-9 pr-12 text-sm outline-none transition placeholder:text-slate-400 focus:border-blue-200 focus:bg-white"
                  placeholder="Search anything..."
                  type="search"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md bg-white px-2 py-0.5 text-xs text-slate-500 shadow-sm">
                  F
                </span>
              </label>
              <NotificationBell variant="light" />
              <button
                type="button"
                className="grid h-10 w-10 place-items-center rounded-lg border border-slate-100 bg-white text-slate-600 shadow-sm hover:text-rose-600"
                onClick={onLogout}
                aria-label="Logout"
              >
                <Icon name="logout" className="h-4 w-4" />
              </button>
            </div>
          </div>
        </header>

        <main className="px-2 py-3 lg:px-3">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

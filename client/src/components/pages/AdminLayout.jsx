import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import NotificationBell from '../NotificationBell';
import api from '../../services/api';

const adminNavGroups = [
  {
    label: 'Core HR',
    items: [
      { to: '/admin', label: 'Home', icon: 'home' },
      { to: '/employees', label: 'People', icon: 'users' }
    ]
  },
  {
    label: 'Workforce & Operations',
    items: [
      { to: '/attendance', label: 'Attendance', icon: 'clock', badge: '10' },
      { to: '/salary', label: 'Employee Salary', icon: 'pay' },
      { to: '/leaves', label: 'Leave', icon: 'workflow' },
      { to: '/documents', label: 'Documents', icon: 'folder' }
    ]
  },
  {
    label: 'General',
    items: [{ to: '/settings', label: 'Settings', icon: 'settings' }]
  }
];

function Icon({ name, className = 'h-4 w-4' }) {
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
    home: (
      <>
        <path d="m3 10 9-7 9 7" />
        <path d="M5 10v10h14V10" />
        <path d="M9 20v-6h6v6" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    pay: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
        <path d="M7 15h3" />
      </>
    ),
    folder: (
      <>
        <path d="M3 7h6l2 2h10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
        <path d="M3 7V5a2 2 0 0 1 2-2h4l2 4" />
      </>
    ),
    workflow: (
      <>
        <rect x="3" y="4" width="6" height="6" rx="1" />
        <rect x="15" y="14" width="6" height="6" rx="1" />
        <path d="M9 7h3a3 3 0 0 1 3 3v7" />
        <path d="M12 17h3" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21a2 2 0 1 1-4 0v-.09A1.7 1.7 0 0 0 8.6 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H3a2 2 0 1 1 0-4h.09A1.7 1.7 0 0 0 4.6 8.6a1.7 1.7 0 0 0-.34-1.88l-.06-.06A2 2 0 1 1 7.03 3.83l.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V3a2 2 0 1 1 4 0v.09A1.7 1.7 0 0 0 15.4 4.6a1.7 1.7 0 0 0 1.88-.34l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.7 1.7 0 0 0 19.4 9c.16.39.39.73.7 1 .31.27.7.4 1.11.4H21a2 2 0 1 1 0 4h-.09A1.7 1.7 0 0 0 19.4 15Z" />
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
    ),
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
      </>
    )
  };

  return <svg {...common}>{paths[name]}</svg>;
}

function getInitials(user) {
  const value = user?.name || user?.email || 'Admin';
  return value
    .split(/[ @.]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

export default function AdminLayout({ user, onLogout }) {
  const [profilePhoto, setProfilePhoto] = useState('');

  useEffect(() => {
    let active = true;

    const loadProfilePhoto = async () => {
      try {
        const res = await api.get('/profile');
        const photo = res.data?.employee?.profilePhoto || res.data?.profile?.profileImage || '';
        if (active) setProfilePhoto(photo);
      } catch {
        if (active) setProfilePhoto('');
      }
    };

    loadProfilePhoto();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f6f5f2] text-neutral-950 lg:flex">
      <aside className="border-b border-neutral-200 bg-[#f1f0ee] lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:border-b-0 lg:border-r">
        <div className="flex h-full flex-col gap-5 px-4 py-4">
          <div className="flex items-center justify-between">
            <Link to="/admin" className="flex items-center gap-2 font-semibold">
              <span className="grid h-7 w-7 grid-cols-2 gap-1 rounded-md bg-white p-1 shadow-sm">
                <span className="rounded-sm bg-orange-500" />
                <span className="rounded-sm bg-amber-500" />
                <span className="rounded-sm bg-amber-600" />
                <span className="rounded-sm bg-orange-600" />
              </span>
              <span>Employra</span>
            </Link>
            <button
              type="button"
              className="hidden rounded-md border border-neutral-200 bg-white p-2 text-neutral-500 shadow-sm transition hover:text-neutral-900 lg:inline-flex"
              aria-label="Collapse sidebar"
            >
              <span aria-hidden="true">&lt;&lt;</span>
            </button>
          </div>

          <label className="relative block">
            <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              className="h-10 w-full rounded-lg border border-neutral-200 bg-white pl-9 pr-12 text-sm shadow-sm outline-none transition placeholder:text-neutral-400 focus:border-neutral-400"
              placeholder="Search"
              type="search"
            />
            <span className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md border border-neutral-200 px-2 py-0.5 text-xs text-neutral-400">
              F
            </span>
          </label>

          <nav className="space-y-5 overflow-y-auto pb-4">
            {adminNavGroups.map((group) => (
              <div key={group.label}>
                <p className="mb-2 text-xs font-medium text-neutral-500">{group.label}</p>
                <div className="space-y-1">
                  {group.items.map((item) => (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      end={item.to === '/admin'}
                      className={({ isActive }) =>
                        `flex h-9 items-center gap-3 rounded-md px-3 text-sm transition ${
                          isActive
                            ? 'bg-white font-semibold text-neutral-950 shadow-sm ring-1 ring-neutral-200'
                            : 'text-neutral-600 hover:bg-white hover:text-neutral-950'
                        }`
                      }
                    >
                      <Icon name={item.icon} className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.badge ? <span className="text-xs text-neutral-500">{item.badge}</span> : null}
                    </NavLink>
                  ))}
                </div>
              </div>
            ))}
          </nav>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-10 border-b border-neutral-200 bg-[#f6f5f2]/95 px-4 py-3 backdrop-blur lg:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="truncate text-lg font-semibold">Cloud Employee Portal</h1>
            </div>
            <div className="flex items-center gap-3">
              <Link
                to="/settings/profile"
                className="hidden items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-2 shadow-sm transition hover:border-neutral-300 sm:flex"
                aria-label="Edit admin profile"
              >
                <span className="grid h-9 w-9 place-items-center overflow-hidden rounded-md bg-neutral-900 text-xs font-semibold text-white">
                  {profilePhoto ? (
                    <img className="h-full w-full object-cover" src={profilePhoto} alt="Admin profile" />
                  ) : (
                    getInitials(user)
                  )}
                </span>
                <div className="max-w-40">
                  <p className="truncate text-sm font-medium text-neutral-950">{user?.name || 'Admin'}</p>
                  <p className="truncate text-xs text-neutral-500">{user?.email || '-'}</p>
                </div>
                <Icon name="edit" className="h-4 w-4 shrink-0 text-neutral-400" />
              </Link>
              <NotificationBell variant="light" />
              <button
                type="button"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 shadow-sm transition hover:border-rose-200 hover:text-rose-600"
                onClick={onLogout}
              >
                <Icon name="logout" className="h-4 w-4" />
                Logout
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 py-5 lg:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

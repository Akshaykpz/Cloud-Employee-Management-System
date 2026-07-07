import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { getStoredUser } from '../../../services/auth';

export default function SettingsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const user = getStoredUser();
  
  const settingsTabs = [
    { id: 'profile', label: 'Profile', path: '/settings/profile' }
  ];

  const activeTab = settingsTabs.find(tab => location.pathname === tab.path || location.pathname.startsWith(tab.path + '/')) || settingsTabs[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-bold text-slate-950">Settings</h2>
        <p className="text-sm text-slate-500">{user?.role === 'admin' ? 'Admin account controls' : 'Account controls'}</p>
      </div>

      <nav className="flex gap-2 border-b border-slate-200" aria-label="Settings tabs">
        {settingsTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => navigate(tab.path)}
            className={`-mb-px rounded-t-lg border border-transparent px-4 py-2 text-sm font-medium transition-colors ${
              activeTab.id === tab.id
                ? 'border-slate-200 border-b-[#f6f5f2] bg-[#f6f5f2] text-slate-950'
                : 'text-slate-600 hover:bg-white hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </nav>

      <Outlet />
    </div>
  );
}

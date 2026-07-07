import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../../services/api';
import { getStoredUser, setSession, getToken } from '../../../services/auth';

const privilegeItems = [
  { title: 'Employee Records', detail: 'Profile administration' },
  { title: 'Attendance & Leave', detail: 'Workforce approvals' },
  { title: 'Payroll', detail: 'Salary operations' },
  { title: 'Documents', detail: 'Document verification' }
];

const formSections = [
  {
    title: 'Identity',
    fields: [
      { key: 'name', label: 'Full Name', type: 'text', required: true },
      { key: 'email', label: 'Email', type: 'email', required: true }
    ]
  },
  {
    title: 'Contact',
    fields: [
      { key: 'phone', label: 'Phone', type: 'text' },
      { key: 'mobile', label: 'Mobile', type: 'text' }
    ]
  },
  {
    title: 'Organization',
    fields: [
      { key: 'department', label: 'Department', type: 'text' },
      { key: 'designation', label: 'Designation', type: 'text' }
    ]
  },
  {
    title: 'Location',
    fields: [
      { key: 'address', label: 'Address', type: 'text', wide: true },
      { key: 'city', label: 'City', type: 'text' },
      { key: 'country', label: 'Country', type: 'text' }
    ]
  }
];

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  mobile: '',
  department: '',
  designation: '',
  address: '',
  city: '',
  country: ''
};

function getInitials(name = '') {
  return (
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('') || 'AD'
  );
}

function formatDate(value) {
  return value
    ? new Date(value).toLocaleDateString([], {
        year: 'numeric',
        month: 'short',
        day: '2-digit'
      })
    : '-';
}

export default function AdminProfilePage() {
  const fileInputRef = useRef(null);
  const storedUser = getStoredUser();
  const [profileData, setProfileData] = useState(null);
  const [formData, setFormData] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const employee = profileData?.employee || {};
  const profile = profileData?.profile || {};

  const display = useMemo(
    () => ({
      name: employee.name || storedUser?.name || 'Admin',
      email: employee.email || storedUser?.email || '-',
      role: employee.role || storedUser?.role || 'admin',
      employeeCode: employee.employeeCode || '-',
      department: employee.department || profile.department || 'General',
      designation: employee.designation || profile.designation || 'Administrator',
      phone: employee.phone || profile.phone || '',
      mobile: employee.mobile || profile.mobile || '',
      address: employee.address || profile.address || '',
      city: profile.city || '',
      country: profile.country || '',
      photo: employee.profilePhoto || profile.profileImage || '',
      status: employee.status || 'Active',
      joinedOn: employee.createdAt || profile.createdAt
    }),
    [employee, profile, storedUser]
  );

  const completion = useMemo(() => {
    const fields = ['name', 'email', 'phone', 'mobile', 'department', 'designation', 'address', 'city', 'country'];
    const completed = fields.filter((field) => String(formData[field] || '').trim()).length;
    return Math.round((completed / fields.length) * 100);
  }, [formData]);

  const profileStats = [
    { label: 'Profile', value: `${completion}%` },
    { label: 'Department', value: display.department || '-' },
    { label: 'Status', value: display.status },
    { label: 'Updated', value: formatDate(profile.updatedAt || employee.updatedAt) }
  ];

  const loadProfile = async () => {
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });
      const res = await api.get('/profile');
      setProfileData(res.data);
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to load profile.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  useEffect(() => {
    setFormData({
      name: display.name === 'Admin' ? '' : display.name,
      email: display.email === '-' ? '' : display.email,
      phone: display.phone,
      mobile: display.mobile,
      department: display.department,
      designation: display.designation,
      address: display.address,
      city: display.city,
      country: display.country
    });
  }, [display]);

  const updateStoredUser = (updates) => {
    const token = getToken();
    if (!token || !storedUser) return;
    setSession({ token, user: { ...storedUser, ...updates } }, localStorage.getItem('authStorage') === 'local');
  };

  const handleFieldChange = (field, value) => {
    setFormData((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setFormData({
      name: display.name === 'Admin' ? '' : display.name,
      email: display.email === '-' ? '' : display.email,
      phone: display.phone,
      mobile: display.mobile,
      department: display.department,
      designation: display.designation,
      address: display.address,
      city: display.city,
      country: display.country
    });
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    try {
      setSaving(true);
      setMessage({ type: '', text: '' });
      await api.put('/profile', formData);
      updateStoredUser({ name: formData.name, email: formData.email, phone: formData.phone });
      setMessage({ type: 'success', text: 'Profile updated successfully.' });
      await loadProfile();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update profile.' });
    } finally {
      setSaving(false);
    }
  };

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Please choose a valid image file.' });
      event.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setSaving(true);
        setMessage({ type: '', text: '' });
        await api.put('/profile', { profileImage: reader.result });
        setMessage({ type: 'success', text: 'Profile photo updated successfully.' });
        await loadProfile();
      } catch (error) {
        setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to update profile photo.' });
      } finally {
        setSaving(false);
        event.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
        Loading admin profile...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {message.text ? (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            message.type === 'success'
              ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          {message.text}
        </div>
      ) : null}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 bg-slate-950 px-6 py-5 text-white">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="relative h-20 w-20 shrink-0">
                <div className="grid h-20 w-20 place-items-center overflow-hidden rounded-xl border border-white/20 bg-white/10 text-2xl font-semibold">
                  {display.photo ? (
                    <img className="h-full w-full object-cover" src={display.photo} alt={`${display.name} profile`} />
                  ) : (
                    getInitials(display.name)
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                  className="absolute -bottom-2 -right-2 grid h-9 w-9 place-items-center rounded-lg border border-white/20 bg-white text-slate-900 shadow-sm disabled:opacity-60"
                  aria-label="Change profile photo"
                >
                  <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3M8 8l4-4 4 4M12 4v12" />
                  </svg>
                </button>
                <input ref={fileInputRef} className="hidden" type="file" accept="image/*" onChange={handlePhotoChange} />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-2xl font-semibold">{display.name}</h3>
                  <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-200">
                    {display.status}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-300">{display.designation}</p>
                <p className="mt-1 truncate text-sm text-slate-400">{display.email}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:w-[34rem]">
              {profileStats.map((stat) => (
                <div key={stat.label} className="rounded-lg border border-white/10 bg-white/5 px-3 py-2">
                  <p className="text-xs text-slate-400">{stat.label}</p>
                  <p className="mt-1 truncate text-sm font-semibold text-white">{stat.value || '-'}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid gap-0 lg:grid-cols-[17rem_1fr]">
          <aside className="border-b border-slate-200 bg-slate-50 p-5 lg:border-b-0 lg:border-r">
            <dl className="space-y-5">
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Admin ID</dt>
                <dd className="mt-1 text-sm font-medium text-slate-950">{display.employeeCode}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Role</dt>
                <dd className="mt-1 text-sm font-medium capitalize text-slate-950">{display.role}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Joined</dt>
                <dd className="mt-1 text-sm font-medium text-slate-950">{formatDate(display.joinedOn)}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-slate-500">Primary Contact</dt>
                <dd className="mt-1 break-words text-sm font-medium text-slate-950">{display.phone || display.mobile || '-'}</dd>
              </div>
            </dl>

            <div className="mt-6 border-t border-slate-200 pt-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Access</p>
              <div className="mt-3 space-y-2">
                {privilegeItems.map((item) => (
                  <div key={item.title} className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                    <p className="text-sm font-medium text-slate-950">{item.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>

          <form onSubmit={handleSaveProfile} className="min-w-0 p-5">
            <div className="space-y-6">
              {formSections.map((section) => (
                <section key={section.title}>
                  <div className="mb-3 flex items-center gap-3">
                    <span className="h-px flex-1 bg-slate-200" />
                    <h3 className="text-xs font-semibold uppercase text-slate-500">{section.title}</h3>
                    <span className="h-px flex-1 bg-slate-200" />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    {section.fields.map((field) => (
                      <label key={field.key} className={field.wide ? 'block md:col-span-2' : 'block'}>
                        <span className="text-sm font-medium text-slate-700">{field.label}</span>
                        <input
                          type={field.type}
                          value={formData[field.key]}
                          onChange={(e) => handleFieldChange(field.key, e.target.value)}
                          className="mt-1 h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none transition focus:border-slate-600 focus:ring-2 focus:ring-slate-100"
                          required={field.required}
                        />
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>

            <div className="mt-6 flex flex-col-reverse gap-3 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className="rounded-lg border border-slate-300 bg-white px-5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                Reset
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-950 px-5 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>
      </section>
    </div>
  );
}

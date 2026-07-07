import { useEffect, useMemo, useRef, useState } from 'react';
import api from '../../../services/api';
import { getStoredUser } from '../../../services/auth';

const fieldLabels = [
  { key: 'employeeCode', label: 'Employee ID' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'designation', label: 'Designation' },
  { key: 'department', label: 'Department' }
];

function getInitials(name = '') {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('') || 'EP';
}

export default function ProfilePage() {
  const fileInputRef = useRef(null);
  const loginUser = getStoredUser();
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const employee = profileData?.employee || {};
  const profile = profileData?.profile || {};
  const display = useMemo(() => ({
    name: employee.name || loginUser?.name || 'Employee',
    employeeCode: employee.employeeCode || employee._id || '-',
    email: employee.email || loginUser?.email || '-',
    phone: employee.phone || employee.mobile || profile.phone || profile.mobile || '-',
    designation: employee.designation || profile.designation || '-',
    department: employee.department || profile.department || '-',
    photo: employee.profilePhoto || profile.profileImage || ''
  }), [employee, loginUser, profile]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      setMessage('');
      const res = await api.get('/profile');
      setProfileData(res.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to load profile.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage('Please choose a valid image file.');
      return;
    }

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        setSaving(true);
        setMessage('');
        await api.put('/profile', { profileImage: reader.result });
        setMessage('Profile picture updated successfully.');
        await loadProfile();
      } catch (error) {
        setMessage(error.response?.data?.message || 'Failed to update profile picture.');
      } finally {
        setSaving(false);
        event.target.value = '';
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <div>
        <h2 className="text-2xl font-bold text-slate-950">Employee Profile</h2>
        <p className="mt-1 text-sm text-slate-500">View your profile details and update only your profile picture.</p>
      </div>

      {message ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">{message}</div>
      ) : null}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">Loading profile...</div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="bg-gradient-to-r from-blue-600 to-emerald-500 px-6 py-8 text-white">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-center gap-4">
                <div className="grid h-24 w-24 place-items-center overflow-hidden rounded-2xl border-4 border-white/70 bg-white/20 text-2xl font-bold shadow-lg">
                  {display.photo ? (
                    <img className="h-full w-full object-cover" src={display.photo} alt={`${display.name} profile`} />
                  ) : (
                    getInitials(display.name)
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium text-white/80">Employee</p>
                  <h3 className="mt-1 text-3xl font-bold">{display.name}</h3>
                  <p className="mt-1 text-sm text-white/85">{display.designation}</p>
                </div>
              </div>

              <div>
                <input ref={fileInputRef} className="hidden" type="file" accept="image/*" onChange={handlePhotoChange} />
                <button
                  type="button"
                  className="rounded-xl bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:cursor-not-allowed disabled:opacity-70"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={saving}
                >
                  {saving ? 'Uploading...' : 'Update Profile Picture'}
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-4 p-6 sm:grid-cols-2 lg:grid-cols-3">
            {fieldLabels.map((field) => (
              <div key={field.key} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{field.label}</p>
                <p className="mt-2 break-words text-sm font-semibold text-slate-950">{display[field.key]}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

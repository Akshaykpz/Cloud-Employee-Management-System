import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';
import { AttendanceConfirmDialog, AttendanceSuccessDialog, EarlyCheckoutReasonDialog } from '../../attendance/AttendanceDialogs';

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
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    login: (
      <>
        <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
        <path d="m10 17 5-5-5-5" />
        <path d="M15 12H3" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <path d="m16 17 5-5-5-5" />
        <path d="M21 12H9" />
      </>
    ),
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9 12 2 2 4-5" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v3" />
        <path d="M12 19v3" />
        <path d="M2 12h3" />
        <path d="M19 12h3" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="3" />
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <path d="M3 10h18" />
      </>
    )
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

function formatNow(value) {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }).format(value);
}

function formatTime(value) {
  if (!value) return '-';
  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit'
  }).format(new Date(value));
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getTimeLeftLabel() {
  const now = new Date();
  const target = new Date();
  target.setHours(9, 30, 0, 0);
  const diff = target - now;
  if (diff <= 0) return 'Marked late window';
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return hours ? `${hours}h ${remainingMinutes}m` : `${remainingMinutes}m`;
}

const getWorkedHours = (checkInTime) => (checkInTime ? (new Date() - new Date(checkInTime)) / (1000 * 60 * 60) : 0);

export default function EmployeeDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [clock, setClock] = useState(new Date());
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [pendingAction, setPendingAction] = useState(null);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [earlyReason, setEarlyReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setMessage('');
      const res = await api.get('/dashboard/employee');
      setDashboard(res.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load employee dashboard.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = window.setTimeout(() => setSuccessMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const performAttendanceAction = async (type, reason = '') => {
    try {
      setActionLoading(true);
      setMessage('');
      const endpoint = type === 'check-out' ? '/attendance/check-out' : '/attendance/check-in';
      const payload = type === 'check-out' ? { earlyCheckOutReason: reason } : {};
      await api.post(endpoint, payload);
      setSuccessMessage(type === 'check-in' ? 'Check-In completed successfully.' : 'Check-Out completed successfully.');
      await loadDashboard();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Attendance action failed.');
    } finally {
      setActionLoading(false);
    }
  };

  const requestAttendanceAction = () => {
    const checkedInNow = Boolean(dashboard?.checkInTime);
    const checkedOutNow = Boolean(dashboard?.checkOutTime);
    if (checkedInNow && checkedOutNow) return;
    setPendingAction(checkedInNow ? 'check-out' : 'check-in');
  };

  const confirmAttendanceAction = async () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action === 'check-out' && getWorkedHours(dashboard?.checkInTime) < 8) {
      setEarlyReason('');
      setReasonError('');
      setReasonOpen(true);
      return;
    }
    await performAttendanceAction(action);
  };

  const submitEarlyReason = async () => {
    if (!earlyReason.trim()) {
      setReasonError('Reason is required.');
      return;
    }
    setReasonOpen(false);
    await performAttendanceAction('check-out', earlyReason.trim());
  };

  const summary = dashboard?.attendanceSummary || {};
  const attendanceRate = summary.attendanceRate || 0;
  const checkedIn = Boolean(dashboard?.checkInTime);
  const checkedOut = Boolean(dashboard?.checkOutTime);
  const attendanceButtonLabel = checkedOut ? 'Day Complete' : checkedIn ? 'Check Out' : 'Mark Present';
  const employeeName = dashboard?.employee?.name || 'Employee';
  const firstName = employeeName.split(' ')[0];

  const statCards = useMemo(() => ([
    {
      label: 'Average hours',
      value: `${summary.averageHours || 0}h`,
      icon: 'clock',
      tone: 'blue'
    },
    {
      label: 'Average check-in',
      value: summary.averageCheckInTime || '-',
      icon: 'login',
      tone: 'blue'
    },
    {
      label: 'On-time arrival',
      value: `${summary.expectedWorkDays ? Math.round((summary.onTimeDays / summary.expectedWorkDays) * 100) : 0}%`,
      icon: 'clock',
      tone: 'green'
    },
    {
      label: 'Average check-out',
      value: summary.averageCheckOutTime || '-',
      icon: 'logout',
      tone: 'orange'
    }
  ]), [summary]);

  return (
    <div className="w-full max-w-none space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-2xl font-bold text-[#111a55]">
            {getGreeting()}, {firstName}!
          </h2>
          <p className="mt-2 text-sm text-slate-500">
            You have {dashboard?.pendingLeaves || 0} leave request pending.
          </p>
        </div>
        <div className="flex min-w-64 items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
          <div>
            <p className="text-xs text-slate-500">Current time</p>
            <p className="mt-1 text-sm font-semibold text-slate-950">{formatNow(clock)}</p>
          </div>
          <Icon name="clock" className="h-8 w-8 text-[#111a55]" />
        </div>
      </div>

      {message ? (
        <div className="rounded-xl border border-blue-100 bg-blue-50 px-4 py-3 text-sm text-blue-700">{message}</div>
      ) : null}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500 shadow-sm">
          Loading employee dashboard...
        </div>
      ) : (
        <div className="grid gap-2 lg:grid-cols-[300px_minmax(350px,1fr)_300px] 2xl:grid-cols-[320px_minmax(380px,1fr)_320px]">
          <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm 2xl:p-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <h3 className="font-semibold text-[#111a55]">Today</h3>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${checkedIn ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                {checkedIn ? dashboard?.todayAttendance?.status || 'Present' : 'Absent'}
              </span>
            </div>

            <div className="grid gap-3 py-3 sm:grid-cols-[1fr_auto]">
              <div className="space-y-4">
                <Icon name="target" className="h-8 w-8 text-blue-500" />
                <p className="text-sm leading-6 text-slate-600">
                  {checkedIn
                    ? `Checked in at ${formatTime(dashboard.checkInTime)}${checkedOut ? ` and checked out at ${formatTime(dashboard.checkOutTime)}` : ''}.`
                    : 'You have not marked yourself as present today.'}
                </p>
                <p className="border-l-2 border-red-400 pl-3 text-sm text-slate-600">
                  Time left : <span className="font-semibold text-red-500">{checkedIn ? 'Marked' : getTimeLeftLabel()}</span>
                </p>
              </div>

              <div className="grid place-items-center">
                <div
                  className="relative grid h-28 w-28 place-items-center rounded-full 2xl:h-32 2xl:w-32"
                  style={{ background: `conic-gradient(#facc15 ${attendanceRate}%, #edf2f7 ${attendanceRate}% 100%)` }}
                >
                  <div className="grid h-20 w-20 place-items-center rounded-full bg-white text-center shadow-inner 2xl:h-24 2xl:w-24">
                    <div>
                      <p className="text-2xl font-bold text-slate-900">{attendanceRate}%</p>
                      <p className="text-xs text-slate-500">in office</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className="h-12 w-full rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              onClick={requestAttendanceAction}
              disabled={actionLoading || checkedOut}
            >
              {actionLoading ? 'Saving...' : attendanceButtonLabel}
            </button>
          </section>

          <section className="grid gap-2 sm:grid-cols-2">
            {statCards.map((card) => (
              <div key={card.label} className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm 2xl:p-4">
                <span
                  className={`grid h-9 w-9 place-items-center rounded-full ${
                    card.tone === 'green' ? 'bg-emerald-50 text-emerald-600' : card.tone === 'orange' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-500'
                  }`}
                >
                  <Icon name={card.icon} className="h-5 w-5" />
                </span>
                <p className="mt-4 text-sm font-semibold text-slate-500">{card.label}</p>
                <p className={`mt-2 text-xl font-bold 2xl:text-2xl ${card.tone === 'green' ? 'text-emerald-600' : 'text-slate-950'}`}>
                  {card.value}
                </p>
              </div>
            ))}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm 2xl:p-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-5">
              <h3 className="font-semibold text-[#111a55]">My Attendance</h3>
              <Link to="/attendance" className="text-sm font-semibold text-blue-600 hover:text-blue-700">
                View Stats
              </Link>
            </div>

            <div className="grid gap-3 py-4 sm:grid-cols-[1fr_auto]">
              <div className="space-y-3 text-xs 2xl:text-sm">
                <p className="flex items-center gap-3 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  <span className="font-semibold text-slate-950">{summary.onTimeDays || 0}</span> on time
                </p>
                <p className="flex items-center gap-3 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-yellow-400" />
                  <span className="font-semibold text-slate-950">{summary.approvedLeaveDays || 0}</span> on leave
                </p>
                <p className="flex items-center gap-3 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-red-500" />
                  <span className="font-semibold text-slate-950">{summary.lateDays || 0}</span> late attendance
                </p>
                <p className="flex items-center gap-3 text-slate-600">
                  <span className="h-2 w-2 rounded-full bg-slate-500" />
                  <span className="font-semibold text-slate-950">{summary.absentDays || 0}</span> absent
                </p>
              </div>

              <div className="grid place-items-center">
                <div
                  className="relative grid h-28 w-28 place-items-center rounded-full 2xl:h-36 2xl:w-36"
                  style={{
                    background: `conic-gradient(#2cb890 0 ${attendanceRate}%, #ef3b16 ${attendanceRate}% ${Math.min(attendanceRate + (summary.lateDays || 0) * 5, 100)}%, #facc15 ${Math.min(attendanceRate + (summary.lateDays || 0) * 5, 100)}% 100%)`
                  }}
                >
                  <div className="grid h-20 w-20 place-items-center rounded-full bg-white text-center shadow-inner 2xl:h-24 2xl:w-24">
                    <div>
                      <p className="text-2xl font-bold text-[#111a55]">{summary.presentDays || 0}</p>
                      <p className="text-xs text-slate-500">/{summary.expectedWorkDays || 0}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Icon name="check" className="h-5 w-5 text-emerald-500" />
              Better than {attendanceRate}% monthly target.
            </p>
          </section>
        </div>
      )}
      <AttendanceConfirmDialog
        action={pendingAction}
        open={Boolean(pendingAction)}
        loading={actionLoading}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmAttendanceAction}
      />
      <EarlyCheckoutReasonDialog
        open={reasonOpen}
        reason={earlyReason}
        error={reasonError}
        loading={actionLoading}
        onChange={(value) => {
          setEarlyReason(value);
          setReasonError('');
        }}
        onCancel={() => setReasonOpen(false)}
        onSubmit={submitEarlyReason}
      />
      <AttendanceSuccessDialog message={successMessage} onClose={() => setSuccessMessage('')} />
    </div>
  );
}

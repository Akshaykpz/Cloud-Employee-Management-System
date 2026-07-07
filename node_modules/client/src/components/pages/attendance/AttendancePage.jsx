import { useEffect, useMemo, useState } from 'react';
import api from '../../../services/api';
import { AttendanceConfirmDialog, AttendanceSuccessDialog, EarlyCheckoutReasonDialog } from '../../attendance/AttendanceDialogs';
import { getStoredUser } from '../../../services/auth';

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '-');
const formatTime = (value) => (value ? new Date(value).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-');
const getWorkedHours = (checkInTime) => (checkInTime ? (new Date() - new Date(checkInTime)) / (1000 * 60 * 60) : 0);

export default function AttendancePage() {
  const user = getStoredUser();
  const isAdmin = user?.role === 'admin';
  const [today, setToday] = useState(null);
  const [records, setRecords] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [pendingAction, setPendingAction] = useState(null);
  const [reasonOpen, setReasonOpen] = useState(false);
  const [earlyReason, setEarlyReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [employeeSearch, setEmployeeSearch] = useState('');

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const recordsRequest = isAdmin ? api.get('/attendance/team') : api.get('/attendance/my');
      const todayRequest = isAdmin ? Promise.resolve({ data: null }) : api.get('/attendance/today');
      const [recordsRes, todayRes] = await Promise.all([recordsRequest, todayRequest]);

      setRecords(Array.isArray(recordsRes.data) ? recordsRes.data : recordsRes.data.records || []);
      setToday(todayRes.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to load attendance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  useEffect(() => {
    if (!successMessage) return undefined;
    const timer = window.setTimeout(() => setSuccessMessage(''), 3000);
    return () => window.clearTimeout(timer);
  }, [successMessage]);

  const performAttendanceAction = async (type, reason = '') => {
    try {
      setLoading(true);
      setMessage('');
      const payload = type === 'check-out' ? { earlyCheckOutReason: reason } : {};
      await api.post(`/attendance/${type}`, payload);
      setSuccessMessage(type === 'check-in' ? 'Check-In completed successfully.' : 'Check-Out completed successfully.');
      await fetchAttendance();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Attendance action failed');
    } finally {
      setLoading(false);
    }
  };

  const requestAttendanceAction = (type) => {
    setPendingAction(type);
  };

  const confirmAttendanceAction = async () => {
    const action = pendingAction;
    setPendingAction(null);
    if (action === 'check-out' && getWorkedHours(today?.checkInTime) < 8) {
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

  const filteredRecords = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    if (!isAdmin || !query) return records;

    return records.filter((record) => {
      const employee = record.employeeId || record.userId || {};
      return [
        employee.name,
        employee.employeeCode,
        employee.email,
        employee.department,
        employee.designation,
        record.status
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [employeeSearch, isAdmin, records]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Attendance</h2>
        <p className="mt-2 text-sm text-slate-600">
          {isAdmin ? 'Review team attendance history.' : 'Check in, check out, and review your attendance history.'}
        </p>
        {!isAdmin ? (
          <div className="mt-6 flex flex-wrap gap-4">
            <button
              className="rounded bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-70"
              disabled={loading || Boolean(today?.checkInTime)}
              onClick={() => requestAttendanceAction('check-in')}
              type="button"
            >
              Check In
            </button>
            <button
              className="rounded bg-rose-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-70"
              disabled={loading || !today?.checkInTime || Boolean(today?.checkOutTime)}
              onClick={() => requestAttendanceAction('check-out')}
              type="button"
            >
              Check Out
            </button>
          </div>
        ) : null}
        {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">{isAdmin ? 'Team Attendance' : 'Your Attendance'}</h3>
            {isAdmin ? (
              <p className="mt-1 text-sm text-slate-500">
                Showing {filteredRecords.length} of {records.length} records
              </p>
            ) : null}
          </div>
          {isAdmin ? (
            <input
              type="search"
              value={employeeSearch}
              onChange={(e) => setEmployeeSearch(e.target.value)}
              placeholder="Search employee"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 md:w-72"
            />
          ) : null}
        </div>
        <div className="mt-4 overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="px-4 py-3">Date</th>
                {isAdmin ? <th className="px-4 py-3">Employee</th> : null}
                <th className="px-4 py-3">Check In</th>
                <th className="px-4 py-3">Check Out</th>
                <th className="px-4 py-3">Hours</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>

              {filteredRecords.map((record) => (
                <tr key={record._id} className="border-b">
                  <td className="px-4 py-3">{formatDate(record.date)}</td>
                  {isAdmin ? <td className="px-4 py-3">{record.employeeId?.name || record.userId?.name || '-'}</td> : null}
                  <td className="px-4 py-3">{formatTime(record.checkInTime)}</td>
                  <td className="px-4 py-3">{formatTime(record.checkOutTime)}</td>
                  <td className="px-4 py-3">{record.hoursWorked || 0}</td>
                  <td className="px-4 py-3">{record.status}</td>
                </tr>
              ))}

              {!filteredRecords.length ? (
                <tr>
                  <td className="px-4 py-6 text-center text-slate-500" colSpan={isAdmin ? 6 : 5}>
                    {loading ? 'Loading attendance...' : records.length ? 'No attendance records match your search.' : 'No attendance records found.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      <AttendanceConfirmDialog
        action={pendingAction}
        open={Boolean(pendingAction)}
        loading={loading}
        onCancel={() => setPendingAction(null)}
        onConfirm={confirmAttendanceAction}
      />

      <EarlyCheckoutReasonDialog

        open={reasonOpen}

        reason={earlyReason}

        error={reasonError}

        loading={loading}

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

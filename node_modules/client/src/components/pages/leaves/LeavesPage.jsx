import { useEffect, useMemo, useState } from 'react';
import api from '../../../services/api';
import { getStoredUser } from '../../../services/auth';

const today = new Date().toISOString().slice(0, 10);
const emptyForm = {
  leaveType: 'Casual',
  startDate: today,
  endDate: today,
  reason: ''
};

const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '-');

export default function LeavesPage() {
  const user = getStoredUser();
  const isAdmin = user?.role === 'admin';
  const [form, setForm] = useState(emptyForm);
  const [leaves, setLeaves] = useState([]);
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [employeeSearch, setEmployeeSearch] = useState('');

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await api.get(isAdmin ? '/leaves/all' : '/leaves/my');
      setLeaves(res.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to fetch leaves');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await api.post('/leaves/apply', form);
      setMessage(res.data.message);
      setForm(emptyForm);
      await fetchLeaves();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to apply leave');
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (leaveId) => {
    try {
      setLoading(true);
      const res = await api.patch(`/leaves/${leaveId}/approve`);
      setMessage(res.data.message);
      await fetchLeaves();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to approve leave');
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (leaveId) => {
    const rejectionReason = window.prompt('Reject reason');
    if (!rejectionReason?.trim()) return;

    try {
      setLoading(true);
      const res = await api.patch(`/leaves/${leaveId}/reject`, { rejectionReason: rejectionReason.trim() });
      setMessage(res.data.message);
      await fetchLeaves();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to reject leave');
    } finally {
      setLoading(false);
    }
  };

  const filteredLeaves = useMemo(() => {
    const query = employeeSearch.trim().toLowerCase();
    if (!isAdmin || !query) return leaves;

    return leaves.filter((leave) => {
      const employee = leave.employeeId || leave.userId || {};
      return [
        employee.name,
        employee.employeeCode,
        employee.email,
        employee.department,
        employee.designation,
        leave.leaveType,
        leave.reason,
        leave.status
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [employeeSearch, isAdmin, leaves]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Leave Management</h2>
        <p className="mt-2 text-sm text-slate-600">
          {isAdmin ? 'Approve or reject employee leave requests.' : 'Apply for leave and track approval status.'}
        </p>
        {!isAdmin ? (
          <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <select
              className="rounded border px-3 py-2"
              value={form.leaveType}
              onChange={(e) => setForm({ ...form, leaveType: e.target.value })}
            >
              <option value="Casual">Casual</option>
              <option value="Sick">Sick</option>
              <option value="Earned">Earned</option>
              <option value="Maternity">Maternity</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
            <input
              className="rounded border px-3 py-2"
              type="date"
              value={form.startDate}
              onChange={(e) => setForm({ ...form, startDate: e.target.value })}
              required
            />
            <input
              className="rounded border px-3 py-2"
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              required
            />
            <textarea
              className="rounded border px-3 py-2 md:col-span-2"
              placeholder="Reason"
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              required
            />
            <button className="rounded bg-sky-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-70" disabled={loading}>
              Apply Leave
            </button>
          </form>
        ) : null}
        {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
      </div>

      <div className="rounded-xl bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold">{isAdmin ? 'Leave Requests' : 'Your Leave Requests'}</h3>
            {isAdmin ? (
              <p className="mt-1 text-sm text-slate-500">
                Showing {filteredLeaves.length} of {leaves.length} requests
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
                {isAdmin ? <th className="px-4 py-3">Employee</th> : null}
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Dates</th>
                <th className="px-4 py-3">Days</th>
                <th className="px-4 py-3">Reason</th>
                <th className="px-4 py-3">Status</th>
                {isAdmin ? <th className="px-4 py-3">Actions</th> : null}
              </tr>
            </thead>
            <tbody>
              {filteredLeaves.map((leave) => (
                <tr key={leave._id} className="border-b">
                  {isAdmin ? <td className="px-4 py-3">{leave.employeeId?.name || leave.userId?.name || '-'}</td> : null}
                  <td className="px-4 py-3">{leave.leaveType}</td>
                  <td className="px-4 py-3">{formatDate(leave.startDate)} - {formatDate(leave.endDate)}</td>
                  <td className="px-4 py-3">{leave.numberOfDays}</td>
                  <td className="px-4 py-3">{leave.reason}</td>
                  <td className="px-4 py-3">{leave.status}</td>
                  {isAdmin ? (
                    <td className="px-4 py-3">
                      {leave.status === 'Pending' ? (
                        <>
                          <button className="mr-2 text-emerald-600" disabled={loading} onClick={() => handleApprove(leave._id)} type="button">Approve</button>
                          <button className="text-rose-600" disabled={loading} onClick={() => handleReject(leave._id)} type="button">Reject</button>
                        </>
                      ) : '-'}
                    </td>
                  ) : null}
                </tr>
              ))}
              {!filteredLeaves.length ? (
                <tr>
                  <td className="px-4 py-6 text-center text-slate-500" colSpan={isAdmin ? 7 : 5}>
                    {loading ? 'Loading leave requests...' : leaves.length ? 'No leave requests match your search.' : 'No leave requests found.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

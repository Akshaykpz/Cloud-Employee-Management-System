import { useEffect, useMemo, useState } from 'react';
import api from '../../../services/api';
import { getStoredUser } from '../../../services/auth';

const emptyForm = {
  employeeId: '',
  month: new Date().toISOString().slice(0, 7),
  basicSalary: '',
  bonus: '',
  deduction: '',
  status: 'Pending',
  paymentDate: '',
  remarks: ''
};

const money = (value) => `Rs. ${Number(value || 0).toLocaleString()}`;

const formatDate = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleDateString('en-GB').replaceAll('/', '-');
};

const formatMonth = (value) => {
  if (!value) return '-';
  const [year, month] = value.split('-');
  return new Date(Number(year), Number(month) - 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });
};

const getBasicSalary = (salary) => salary.components?.basicSalary ?? salary.basicPay ?? 0;
const getBonus = (salary) => salary.components?.bonus ?? salary.allowances ?? 0;
const getDeduction = (salary) => salary.deductions ?? 0;

export default function SalaryPage() {
  const user = getStoredUser();
  return user?.role === 'admin' ? <AdminSalaryPage /> : <EmployeeSalaryPage />;
}

function AdminSalaryPage() {
  const [employees, setEmployees] = useState([]);
  const [salaryRecords, setSalaryRecords] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const netSalary = useMemo(() => {
    const basic = Number(form.basicSalary || 0);
    const bonus = Number(form.bonus || 0);
    const deduction = Number(form.deduction || 0);
    return Math.max(basic + bonus - deduction, 0);
  }, [form.basicSalary, form.bonus, form.deduction]);

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data.filter((employee) => employee.status !== 'Deleted'));
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch employees' });
    }
  };

  const fetchSalaryRecords = async () => {
    try {
      const res = await api.get('/salary/team');
      setSalaryRecords(res.data);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch salary records' });
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchSalaryRecords();
  }, []);

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return salaryRecords;

    return salaryRecords.filter((salary) => {
      const employee = salary.employeeId || {};
      return [
        employee.name,
        employee.employeeCode,
        salary.month,
        salary.status,
        salary.remarks
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(query);
    });
  }, [salaryRecords, search]);

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setLoading(true);
      setMessage({ type: '', text: '' });
      await api.post('/salary', {
        ...form,
        basicSalary: Number(form.basicSalary || 0),
        bonus: Number(form.bonus || 0),
        deduction: Number(form.deduction || 0),
        paymentDate: form.paymentDate || null
      });
      setMessage({ type: 'success', text: editingId ? 'Salary updated successfully' : 'Salary saved successfully' });
      resetForm();
      await fetchSalaryRecords();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to save salary' });
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (salary) => {
    setEditingId(salary._id);
    setForm({
      employeeId: salary.employeeId?._id || salary.employeeId || '',
      month: salary.month || emptyForm.month,
      basicSalary: String(getBasicSalary(salary)),
      bonus: String(getBonus(salary)),
      deduction: String(getDeduction(salary)),
      status: salary.status === 'Paid' ? 'Paid' : 'Pending',
      paymentDate: salary.paymentDate ? new Date(salary.paymentDate).toISOString().slice(0, 10) : '',
      remarks: salary.remarks || ''
    });
  };

  const handleMarkPaid = async (salaryId) => {
    try {
      setLoading(true);
      await api.put('/salary/process', {
        salaryId,
        paymentDate: new Date().toISOString().slice(0, 10)
      });
      setMessage({ type: 'success', text: 'Salary marked as paid' });
      await fetchSalaryRecords();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to mark salary as paid' });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (salaryId) => {
    if (!window.confirm('Delete this salary record?')) return;

    try {
      setLoading(true);
      await api.delete(`/salary/${salaryId}`);
      setMessage({ type: 'success', text: 'Salary deleted successfully' });
      if (editingId === salaryId) resetForm();
      await fetchSalaryRecords();
    } catch (error) {
      setMessage({ type: 'error', text: error.response?.data?.message || 'Failed to delete salary' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-950">Employee Salary</h2>
        <p className="mt-1 text-sm text-slate-500">Create, update, and track simple monthly salary payments.</p>
      </div>

      {message.text ? (
        <div className={`rounded-lg px-4 py-3 text-sm ${
          message.type === 'success' ? 'border border-green-200 bg-green-50 text-green-800' : 'border border-red-200 bg-red-50 text-red-800'
        }`}>
          {message.text}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-5 flex flex-col gap-1">
          <h3 className="text-lg font-semibold text-slate-950">{editingId ? 'Edit Salary' : 'Save Salary'}</h3>
          <p className="text-sm text-slate-500">Net salary is calculated automatically from basic salary, bonus, and deduction.</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <label className="block lg:col-span-2">
            <span className="text-sm font-medium text-slate-700">Employee Name / ID</span>
            <select
              value={form.employeeId}
              onChange={(event) => updateForm('employeeId', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
              required
            >
              <option value="">Select employee</option>
              {employees.map((employee) => (
                <option key={employee._id} value={employee._id}>
                  {employee.name} - {employee.employeeCode || employee.email}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Month</span>
            <input
              type="month"
              value={form.month}
              onChange={(event) => updateForm('month', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
              required
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Salary Status</span>
            <select
              value={form.status}
              onChange={(event) => updateForm('status', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
            >
              <option value="Pending">Pending</option>
              <option value="Paid">Paid</option>
            </select>
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Basic Salary</span>
            <input
              type="number"
              min="0"
              value={form.basicSalary}
              onChange={(event) => updateForm('basicSalary', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
              required
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Bonus</span>
            <input
              type="number"
              min="0"
              value={form.bonus}
              onChange={(event) => updateForm('bonus', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
            />
          </label>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Deduction</span>
            <input
              type="number"
              min="0"
              value={form.deduction}
              onChange={(event) => updateForm('deduction', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
            />
          </label>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <p className="text-sm font-medium text-slate-700">Net Salary</p>
            <p className="mt-1 text-lg font-bold text-slate-950">{money(netSalary)}</p>
          </div>
          <label className="block">
            <span className="text-sm font-medium text-slate-700">Payment Date</span>
            <input
              type="date"
              value={form.paymentDate}
              onChange={(event) => updateForm('paymentDate', event.target.value)}
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
            />
          </label>
          <label className="block lg:col-span-3">
            <span className="text-sm font-medium text-slate-700">Remarks</span>
            <input
              value={form.remarks}
              onChange={(event) => updateForm('remarks', event.target.value)}
              placeholder="Optional"
              className="mt-1 h-10 w-full rounded-lg border border-slate-300 px-3 text-sm outline-none focus:border-slate-500"
            />
          </label>
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-3">
          {editingId ? (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel Edit
            </button>
          ) : null}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-60"
          >
            {loading ? 'Saving...' : 'Save Salary'}
          </button>
        </div>
      </form>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-200 px-6 py-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-slate-950">Salary Records</h3>
            <p className="mt-1 text-sm text-slate-500">Showing {filteredRecords.length} of {salaryRecords.length} records</p>
          </div>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search employee or month"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 md:w-72"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Employee</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Month</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Basic</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Bonus</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Deduction</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Net Salary</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Payment Date</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRecords.map((salary) => (
                <tr key={salary._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4">
                    <p className="font-medium text-slate-950">{salary.employeeId?.name || '-'}</p>
                    <p className="text-sm text-slate-500">{salary.employeeId?.employeeCode || '-'}</p>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{formatMonth(salary.month)}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{money(getBasicSalary(salary))}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{money(getBonus(salary))}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">{money(getDeduction(salary))}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-slate-950">{money(salary.netSalary)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                      salary.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {salary.status === 'Paid' ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{formatDate(salary.paymentDate)}</td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleEdit(salary)}
                        className="rounded bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-200"
                      >
                        Edit
                      </button>
                      {salary.status !== 'Paid' ? (
                        <button
                          type="button"
                          onClick={() => handleMarkPaid(salary._id)}
                          disabled={loading}
                          className="rounded bg-green-600 px-3 py-1 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-60"
                        >
                          Mark as Paid
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => handleDelete(salary._id)}
                        disabled={loading}
                        className="rounded bg-red-100 px-3 py-1 text-xs font-medium text-red-700 hover:bg-red-200 disabled:opacity-60"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {!filteredRecords.length ? (
                <tr>
                  <td className="px-6 py-8 text-center text-sm text-slate-500" colSpan={9}>
                    {loading ? 'Loading salary records...' : 'No salary records found.'}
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

function EmployeeSalaryPage() {
  const [salaryHistory, setSalaryHistory] = useState([]);
  const [selectedSalary, setSelectedSalary] = useState(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchSalaryHistory = async () => {
    try {
      setLoading(true);
      const res = await api.get('/salary/history');
      setSalaryHistory(res.data);
    } catch (error) {
      setMessage({ type: 'error', text: 'Failed to fetch salary history' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSalaryHistory();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-950">My Salary</h2>
        <p className="mt-1 text-sm text-slate-500">View your monthly salary and payment status.</p>
      </div>

      {message.text ? (
        <div className={`rounded-lg px-4 py-3 text-sm ${
          message.type === 'success' ? 'border border-green-200 bg-green-50 text-green-800' : 'border border-red-200 bg-red-50 text-red-800'
        }`}>
          {message.text}
        </div>
      ) : null}

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-slate-950">Salary Menu</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50">
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Month</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Net Salary</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Status</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Payment Date</th>
                <th className="px-6 py-3 text-left text-xs font-semibold uppercase text-slate-600">Action</th>
              </tr>
            </thead>
            <tbody>
              {salaryHistory.map((salary) => (
                <tr key={salary._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="px-6 py-4 text-sm font-medium text-slate-950">{formatMonth(salary.month)}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-slate-950">{money(salary.netSalary)}</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                      salary.status === 'Paid' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {salary.status === 'Paid' ? 'Paid' : 'Pending'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-600">{formatDate(salary.paymentDate)}</td>
                  <td className="px-6 py-4">
                    <button
                      type="button"
                      onClick={() => setSelectedSalary(salary)}
                      className="rounded bg-slate-900 px-3 py-1 text-xs font-medium text-white hover:bg-slate-700"
                    >
                      View Details
                    </button>
                  </td>
                </tr>
              ))}

              {!salaryHistory.length ? (
                <tr>
                  <td className="px-6 py-8 text-center text-sm text-slate-500" colSpan={5}>
                    {loading ? 'Loading salary records...' : 'No salary records found.'}
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>

      {selectedSalary ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/75 px-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-xl font-bold text-slate-950">{formatMonth(selectedSalary.month)}</h3>
                <p className="mt-1 text-sm text-slate-500">Salary payment details</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSalary(null)}
                className="rounded-lg border border-slate-200 px-3 py-1 text-sm text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 p-4">
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-500">Basic Salary</span>
                <span className="font-medium text-slate-950">{money(getBasicSalary(selectedSalary))}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-500">Bonus</span>
                <span className="font-medium text-slate-950">{money(getBonus(selectedSalary))}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-500">Deduction</span>
                <span className="font-medium text-slate-950">{money(getDeduction(selectedSalary))}</span>
              </div>
              <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-sm">
                <span className="font-semibold text-slate-700">Net Salary</span>
                <span className="font-bold text-slate-950">{money(selectedSalary.netSalary)}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-500">Status</span>
                <span className="font-medium text-slate-950">{selectedSalary.status === 'Paid' ? 'Paid' : 'Pending'}</span>
              </div>
              <div className="flex justify-between gap-4 text-sm">
                <span className="text-slate-500">Payment Date</span>
                <span className="font-medium text-slate-950">{formatDate(selectedSalary.paymentDate)}</span>
              </div>
              <div className="border-t border-slate-200 pt-3 text-sm">
                <p className="text-slate-500">Remarks</p>
                <p className="mt-1 font-medium text-slate-950">{selectedSalary.remarks || '-'}</p>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

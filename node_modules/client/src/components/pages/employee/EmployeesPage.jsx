import { useEffect, useState } from 'react';
import api from '../../../services/api';

const emptyForm = { name: '', email: '', role: 'employee', department: '', phone: '' };

export default function EmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [message, setMessage] = useState('');

  const fetchEmployees = async () => {
    try {
      const res = await api.get('/employees');
      setEmployees(res.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Failed to fetch employees');
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingId) {
        const res = await api.put(`/employees/${editingId}`, form);
        setMessage(res.data.message || 'Employee updated');
      } else {
        const res = await api.post('/employees', form);
        setMessage(res.data.temporaryPassword
          ? `${res.data.message} Temporary password: ${res.data.temporaryPassword}`
          : res.data.message || 'Employee added');
      }
      setForm(emptyForm);
      setEditingId(null);
      fetchEmployees();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Operation failed');
    }
  };

  const handleEdit = (employee) => {
    setEditingId(employee._id || employee.id);
    setForm({
      name: employee.name || '',
      email: employee.email || '',
      role: employee.role || 'employee',
      department: employee.department || '',
      phone: employee.phone || ''
    });
  };

  const handleDelete = async (id) => {
    try {
      const res = await api.delete(`/employees/${id}`);
      setMessage(res.data.message || 'Employee deleted');
      fetchEmployees();
    } catch (error) {
      setMessage(error.response?.data?.message || 'Delete failed');
    }
  };

  const filteredEmployees = employees.filter((employee) =>
    `${employee.name || ''} ${employee.email || ''} ${employee.department || ''}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-2xl font-semibold">Employees</h2>
        <p className="mt-2 text-sm text-slate-600">Add, edit, delete, and search employees.</p>
        <form className="mt-6 grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
          <input className="rounded border px-3 py-2" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          <input className="rounded border px-3 py-2" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input className="rounded border px-3 py-2" placeholder="Department" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          <input className="rounded border px-3 py-2" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <select className="rounded border px-3 py-2" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="employee">Employee</option>
            <option value="admin">Admin</option>
          </select>
          <button className="rounded bg-sky-600 px-4 py-2 font-medium text-white">{editingId ? 'Update Employee' : 'Add Employee'}</button>
        </form>
        {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold">Employee List</h3>
          <input className="rounded border px-3 py-2" placeholder="Search employees" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-slate-50">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredEmployees.map((employee) => (
                <tr key={employee._id || employee.id} className="border-b">
                  <td className="px-4 py-3">{employee.name}</td>
                  <td className="px-4 py-3">{employee.email}</td>
                  <td className="px-4 py-3">{employee.role}</td>
                  <td className="px-4 py-3">{employee.department}</td>
                  <td className="px-4 py-3">{employee.status}</td>
                  <td className="px-4 py-3">
                    <button className="mr-2 text-sky-600" onClick={() => handleEdit(employee)}>Edit</button>
                    <button className="text-rose-600" onClick={() => handleDelete(employee._id || employee.id)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

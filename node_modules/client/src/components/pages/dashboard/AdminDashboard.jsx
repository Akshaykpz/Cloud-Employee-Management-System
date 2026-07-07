import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../services/api';

const departmentColors = ['#16a34a', '#2563eb', '#dc2626', '#ea580c', '#7c3aed', '#0891b2'];

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return 'No date';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  }).format(new Date(value));
}

function formatChange(value) {
  const amount = Number(value || 0);
  if (!amount) return '0%';
  return `${amount > 0 ? '+' : ''}${amount}%`;
}

function DashboardIcon({ name, className = 'h-4 w-4' }) {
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
    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m9 12 2 2 4-5" />
      </>
    ),
    people: (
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
    calendar: (
      <>
        <rect x="3" y="4" width="18" height="17" rx="2" />
        <path d="M8 2v4" />
        <path d="M16 2v4" />
        <path d="M3 10h18" />
      </>
    ),
    pulse: (
      <>
        <path d="M4 13h4l2-6 4 10 2-4h4" />
        <circle cx="12" cy="12" r="9" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14" />
        <path d="M5 12h14" />
      </>
    ),
    file: (
      <>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <path d="M14 2v6h6" />
        <path d="M8 13h8" />
        <path d="M8 17h5" />
      </>
    ),
    pay: (
      <>
        <rect x="3" y="6" width="18" height="12" rx="2" />
        <path d="M3 10h18" />
        <path d="M7 15h3" />
      </>
    ),
    refresh: (
      <>
        <path d="M21 12a9 9 0 0 1-15.5 6.2" />
        <path d="M3 12A9 9 0 0 1 18.5 5.8" />
        <path d="M18 2v4h4" />
        <path d="M6 22v-4H2" />
      </>
    ),
    more: (
      <>
        <circle cx="12" cy="5" r="1" fill="currentColor" stroke="none" />
        <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
        <circle cx="12" cy="19" r="1" fill="currentColor" stroke="none" />
      </>
    )
  };

  return <svg {...common}>{paths[name] || null}</svg>;
}

const toneClasses = {
  emerald: 'bg-emerald-600 text-white shadow-emerald-200',
  blue: 'bg-blue-600 text-white shadow-blue-200',
  red: 'bg-red-600 text-white shadow-red-200',
  orange: 'bg-orange-600 text-white shadow-orange-200'
};

const attendanceClasses = {
  emerald: 'border-emerald-200 bg-emerald-50 text-emerald-950',
  rose: 'border-rose-200 bg-rose-50 text-rose-950',
  orange: 'border-orange-200 bg-orange-50 text-orange-950',
  blue: 'border-blue-200 bg-blue-50 text-blue-950'
};

export default function AdminDashboard() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setMessage('');
      const res = await api.get('/dashboard/admin');
      setDashboard(res.data);
    } catch (error) {
      setMessage(error.response?.data?.message || 'Unable to load dashboard data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = useMemo(() => {
    const weeklyHoursChange = Number(dashboard?.weeklyHoursChange || 0);
    const headcountChange = Number(dashboard?.headcountChange || 0);
    return [
      {
        title: 'Attendance Rate',
        value: `${dashboard?.attendanceRate || 0}%`,
        change: `${dashboard?.presentToday || 0}/${dashboard?.totalEmployees || 0}`,
        caption: 'present today',
        tone: 'emerald',
        icon: 'check',
        to: '/attendance'
      },
      {
        title: 'Headcount Total',
        value: `${dashboard?.totalEmployees || 0} employees`,
        change: formatChange(headcountChange),
        caption: 'this month',
        tone: 'blue',
        icon: 'people',
        to: '/employees'
      },
      {
        title: 'Avg Weekly Hours',
        value: `${dashboard?.avgWeeklyHours || 0} hours`,
        change: formatChange(weeklyHoursChange),
        caption: 'vs previous week',
        tone: weeklyHoursChange < 0 ? 'red' : 'emerald',
        icon: 'clock',
        to: '/attendance'
      },
      {
        title: 'Salary Expense',
        value: formatCurrency(dashboard?.monthlySalaryExpense),
        change: `${dashboard?.salaryGenerated || 0}`,
        caption: `generated for ${dashboard?.month || 'current month'}`,
        tone: 'orange',
        icon: 'pay',
        to: '/salary'
      }
    ];
  }, [dashboard]);

  const departments = dashboard?.departmentStats || [];
  const attendance = [
    { label: 'On time', value: dashboard?.attendanceSummary?.onTime || 0, tone: 'emerald', icon: 'check' },
    { label: 'Late', value: dashboard?.attendanceSummary?.late || 0, tone: 'rose', icon: 'clock' },
    { label: 'Absent', value: dashboard?.attendanceSummary?.absent || 0, tone: 'orange', icon: 'pulse' },
    { label: 'On leave', value: dashboard?.attendanceSummary?.onLeave || 0, tone: 'blue', icon: 'calendar' }
  ];
  const actionItems = dashboard?.actionItems || [];
  const recentEmployees = dashboard?.recentEmployees || [];

  const departmentGradient = useMemo(() => {
    if (!departments.length) return '#f5f5f4';
    let cursor = 0;
    const stops = departments.map((item, index) => {
      const start = cursor;
      const end = index === departments.length - 1 ? 100 : cursor + Number(item.percentage || 0);
      cursor = end;
      const color = departmentColors[index % departmentColors.length];
      return `${color} ${start}% ${end}%`;
    });
    return `conic-gradient(${stops.join(', ')})`;
  }, [departments]);

  return (
    <div className="mx-auto max-w-[1180px] space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-semibold">Dashboard</h2>
        <button
          type="button"
          className="inline-flex h-10 items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 text-sm font-medium text-neutral-700 shadow-sm hover:border-neutral-300"
          onClick={loadDashboard}
        >
          <DashboardIcon name="refresh" />
          Refresh
        </button>
      </div>

      {message ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>
      ) : null}

      {loading ? (
        <div className="rounded-lg border border-neutral-200 bg-white p-6 text-sm text-neutral-500 shadow-sm">
          Loading dashboard data...
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
          <div className="space-y-5">
            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-4">
              {stats.map((item) => (
                <div key={item.title} className="rounded-lg border border-neutral-200 bg-white p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-neutral-600">{item.title}</p>
                    <span className={`grid h-9 w-9 place-items-center rounded-lg shadow-lg ${toneClasses[item.tone]}`}>
                      <DashboardIcon name={item.icon} />
                    </span>
                  </div>
                  <p className="mt-3 text-2xl font-semibold text-neutral-950">{item.value}</p>
                  <p className={`mt-2 text-xs font-semibold ${item.tone === 'red' ? 'text-red-600' : 'text-emerald-600'}`}>
                    {item.change}
                    <span className="ml-2 font-normal text-neutral-500">{item.caption}</span>
                  </p>
                  <div className="mt-4 border-t border-neutral-100 pt-3">
                    <Link to={item.to} className="flex items-center justify-between text-xs font-medium text-neutral-600 hover:text-neutral-950">
                      See detail
                      <span aria-hidden="true">-&gt;</span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.35fr_.65fr]">
              <section className="rounded-lg border border-neutral-200 bg-white shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 px-4 py-3">
                  <h3 className="font-semibold">HR Metrics</h3>
                  <div className="flex rounded-lg border border-neutral-200 bg-neutral-50 p-1 text-xs text-neutral-500">
                    <button className="rounded-md bg-white px-3 py-1 font-medium text-neutral-950 shadow-sm" type="button">
                      Headcount
                    </button>
                    <button className="rounded-md px-3 py-1" type="button">
                      Leaves
                    </button>
                    <button className="rounded-md px-3 py-1" type="button">
                      Payroll
                    </button>
                  </div>
                </div>
                <div className="grid gap-6 p-4 md:grid-cols-[.85fr_1fr]">
                  <div>
                    <p className="text-sm text-neutral-500">Departments</p>
                    <p className="mt-1 text-2xl font-semibold">{departments.length}</p>
                    <div className="mt-5 space-y-3">
                      {departments.length ? departments.map((item, index) => (
                        <div key={item.name} className="flex items-center gap-3 text-sm">
                          <span className="h-3 w-3 rounded-sm" style={{ backgroundColor: departmentColors[index % departmentColors.length] }} />
                          <span className="min-w-0 flex-1 truncate text-neutral-600">{item.name}</span>
                          <span className="font-semibold">{item.percentage}%</span>
                        </div>
                      )) : (
                        <p className="text-sm text-neutral-500">No department data yet.</p>
                      )}
                    </div>
                  </div>
                  <div className="grid place-items-center">
                    <div
                      className="relative h-48 w-48 rounded-full"
                      style={{ background: departmentGradient }}
                      aria-label="Department headcount donut chart"
                      role="img"
                    >
                      <div className="absolute inset-10 rounded-full border-[18px] border-white bg-white shadow-inner" />
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-neutral-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                  <h3 className="font-semibold">Today's Attendance</h3>
                  <button className="rounded-md p-2 text-neutral-500 hover:bg-neutral-100" type="button" onClick={loadDashboard} aria-label="Refresh attendance">
                    <DashboardIcon name="refresh" />
                  </button>
                </div>
                <div className="space-y-3 p-4">
                  {attendance.map((item) => (
                    <div key={item.label} className="flex items-center justify-between gap-3">
                      <div className={`flex h-10 min-w-36 items-center gap-2 rounded-md border px-3 text-sm ${attendanceClasses[item.tone]}`}>
                        <DashboardIcon name={item.icon} />
                        {item.label}
                      </div>
                      <span className="text-sm font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            <section className="rounded-lg border border-neutral-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                <h3 className="font-semibold">Tasks</h3>
                <Link
                  to="/employees"
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-orange-600 px-3 text-sm font-medium text-white shadow-sm transition hover:bg-orange-700"
                >
                  <DashboardIcon name="plus" />
                  Add employee
                </Link>
              </div>
              <div className="divide-y divide-neutral-100 px-4">
                {actionItems.map((task) => (
                  <div key={task.title} className="flex items-center gap-3 py-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-emerald-200 bg-emerald-50 text-emerald-700">
                      <DashboardIcon name="pay" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{task.title}</p>
                      <p className="truncate text-sm text-neutral-500">{task.detail}</p>
                    </div>
                    <div className="hidden items-center gap-2 text-xs text-neutral-500 sm:flex">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      {task.due}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="space-y-5">
            <section className="rounded-lg border border-neutral-200 bg-white shadow-sm">
              <div className="border-b border-neutral-100 px-4 py-3">
                <h3 className="font-semibold">Quick Links</h3>
              </div>
              <div className="space-y-3 p-4">
                <Link className="flex h-11 items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white text-sm font-semibold shadow-sm hover:border-neutral-300" to="/employees">
                  <DashboardIcon name="plus" />
                  Add New Employee
                </Link>
                <Link className="flex h-11 items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white text-sm font-semibold shadow-sm hover:border-neutral-300" to="/leaves">
                  <DashboardIcon name="calendar" />
                  Process Leave Request
                </Link>
                <Link className="flex h-11 items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white text-sm font-semibold shadow-sm hover:border-neutral-300" to="/salary">
                  <DashboardIcon name="file" />
                  Generate Pay Report
                </Link>
                <Link className="flex h-11 items-center justify-center gap-2 rounded-lg border border-neutral-200 bg-white text-sm font-semibold shadow-sm hover:border-neutral-300" to="/documents">
                  <DashboardIcon name="file" />
                  Verify Documents
                </Link>
              </div>
            </section>

            <section className="rounded-lg border border-neutral-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-neutral-100 px-4 py-3">
                <h3 className="font-semibold">Recent Employees</h3>
                <DashboardIcon name="people" className="h-4 w-4 text-neutral-500" />
              </div>
              <div className="divide-y divide-neutral-100 px-4">
                {recentEmployees.length ? recentEmployees.map((employee) => (
                  <div key={employee._id || employee.email} className="py-4">
                    <p className="font-semibold">{employee.name}</p>
                    <p className="mt-1 text-sm text-neutral-500">{employee.department || 'General'}</p>
                    <p className="text-sm text-neutral-500">{formatDate(employee.createdAt)}</p>
                  </div>
                )) : (
                  <p className="py-4 text-sm text-neutral-500">No employees found.</p>
                )}
              </div>
            </section>
          </aside>
        </div>
      )}
    </div>
  );
}

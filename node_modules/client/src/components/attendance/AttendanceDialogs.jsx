export function AttendanceConfirmDialog({ action, open, onCancel, onConfirm, loading }) {
  if (!open) return null;

  const isCheckIn = action === 'check-in';

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 px-4">
      <div className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-5 shadow-2xl" role="dialog" aria-modal="true">
        <div className="flex items-start gap-4">
          <div className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl ${isCheckIn ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}>
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              {isCheckIn ? <path d="m9 12 2 2 4-5" /> : <path d="M12 7v5l3 2" />}
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-950">
              {isCheckIn ? 'Confirm Check-In' : 'Confirm Check-Out'}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              {isCheckIn ? 'Do you want to mark your attendance for today?' : 'Do you want to complete your workday now?'}
            </p>
          </div>
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60" type="button" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-70" type="button" onClick={onConfirm} disabled={loading}>
            {loading ? 'Please wait...' : 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function EarlyCheckoutReasonDialog({ open, reason, error, onChange, onCancel, onSubmit, loading }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/55 px-4">
      <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-5 shadow-2xl" role="dialog" aria-modal="true">
        <div className="flex items-start gap-4">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600">
            <svg className="h-6 w-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
          </div>
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Early Check-Out Reason</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              You have not completed 8 working hours. Please enter a reason to continue check-out.
            </p>
          </div>
        </div>

        <textarea
          className="mt-5 min-h-28 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
          placeholder="Enter reason for early check-out"
          value={reason}
          onChange={(event) => onChange(event.target.value)}
          disabled={loading}
        />
        {error ? <p className="mt-2 text-sm text-rose-600">{error}</p> : null}

        <div className="mt-5 flex justify-end gap-3">
          <button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60" type="button" onClick={onCancel} disabled={loading}>
            Cancel
          </button>
          <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-70" type="button" onClick={onSubmit} disabled={loading}>
            {loading ? 'Saving...' : 'Submit Reason'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function AttendanceSuccessDialog({ message, onClose }) {
  if (!message) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 px-4">
      <div className="w-full max-w-sm rounded-xl border border-emerald-100 bg-white p-6 text-center shadow-2xl" role="status">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-600">
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M20 6 9 17l-5-5" />
          </svg>
        </div>
        <h2 className="mt-4 text-lg font-semibold text-slate-950">Success</h2>
        <p className="mt-2 text-sm text-slate-600">{message}</p>
        <button className="mt-5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700" type="button" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

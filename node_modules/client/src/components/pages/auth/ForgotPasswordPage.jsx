export default function ForgotPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
        <h2 className="text-2xl font-semibold">Forgot password?</h2>
        <p className="mt-2 text-sm text-slate-500">We will send a reset link to your email.</p>
        <form className="mt-6 space-y-4">
          <input className="w-full rounded border border-slate-300 px-3 py-2" placeholder="Email" />
          <button className="w-full rounded bg-sky-600 px-4 py-2 font-medium text-white">Send reset link</button>
        </form>
      </div>
    </div>
  );
}

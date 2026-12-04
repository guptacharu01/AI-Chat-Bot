// Login page.
"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, saveAuth } from "../../lib/api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault(); setError(""); setLoading(true);
    try {
      const data = await api("/auth/login", { method: "POST", body: { email, password } });
      saveAuth(data.token, data.user); router.push("/");
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }
  const inputCls = "w-full rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-4 py-3 text-sm outline-none focus:border-violet-500";
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-violet-100 via-white to-teal-100 dark:from-slate-950 dark:via-slate-900 dark:to-violet-950">
      <form onSubmit={submit} className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-xl p-8 space-y-4">
        <h1 className="text-2xl font-bold text-center">✦ Nova Chat</h1>
        <p className="text-sm text-center text-slate-500">Welcome back! Log in to continue chatting.</p>
        {error && <p className="bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-200 text-sm rounded-xl px-4 py-3">{error}</p>}
        <input className={inputCls} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <input className={inputCls} type="password" placeholder="Password (min 6 characters)" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} />
        <button disabled={loading} className="w-full py-3 rounded-xl bg-gradient-to-r from-violet-600 to-teal-500 text-white font-semibold disabled:opacity-50">Log in</button>
        <p className="text-sm text-center text-slate-500">No account yet? <Link href="/register" className="text-violet-600 font-semibold">Register</Link></p>
      </form>
    </div>
  );
}

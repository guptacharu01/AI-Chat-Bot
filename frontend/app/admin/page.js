// Simple admin dashboard. The backend checks the admin role, so a
// non-admin who opens this page is sent back to the chat.
"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { api, getToken } from "../../lib/api";

export default function AdminPage() {
  const router = useRouter();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    api("/admin/stats").then(setStats).catch((e) => { setError(e.message); setTimeout(() => router.push("/"), 1500); });
  }, [router]);

  if (error) return <p className="p-8 text-center text-rose-600">{error} Redirecting to chat…</p>;
  if (!stats) return <p className="p-8 text-center text-slate-500">Loading stats…</p>;
  const cards = [
    ["Total users", stats.totalUsers], ["Total chats", stats.totalConversations],
    ["Total messages", stats.totalMessages], ["AI replies", stats.totalAiMessages],
    ["Rated replies", stats.ratedMessages],
    ["Average rating", stats.averageRating === null ? "No ratings yet" : stats.averageRating + " (on a -1 to +1 scale)"],
  ];
  return (
    <div className="min-h-screen p-6 max-w-4xl mx-auto">
      <Link href="/" className="text-sm text-violet-600 font-semibold">← Back to chat</Link>
      <h1 className="text-2xl font-bold mt-3">Admin Dashboard</h1>
      <p className="text-sm text-slate-500">How people are using Nova.</p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mt-6">
        {cards.map(([label, value]) => (
          <div key={label} className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 shadow-sm">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
          </div>
        ))}
      </div>
      <h2 className="font-bold mt-8 mb-3">Messages per category</h2>
      <div className="space-y-2">
        {Object.entries(stats.messagesPerCategory).map(([cat, n]) => (
          <div key={cat} className="flex justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm">
            <span className="capitalize">{cat}</span><span className="font-semibold">{n}</span>
          </div>
        ))}
      </div>
      <h2 className="font-bold mt-8 mb-3">Newest users</h2>
      <div className="space-y-2">
        {stats.recentUsers.map((u) => (
          <div key={u._id} className="flex justify-between gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 text-sm">
            <span>{u.name} · {u.email}</span><span className="text-slate-400">{u.role} · {new Date(u.createdAt).toLocaleDateString()}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

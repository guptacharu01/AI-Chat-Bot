// Small panel above the chat: chatbot name + light/dark theme, saved to the server.
"use client";
import { useState } from "react";
import { api } from "../lib/api";

export default function SettingsPanel({ user, onSaved }) {
  const [name, setName] = useState(user?.chatbotName || "Nova");
  const [theme, setTheme] = useState(user?.theme || "dark");
  const [msg, setMsg] = useState("");

  async function save() {
    try {
      const data = await api("/auth/settings", { method: "PUT", body: { chatbotName: name, theme } });
      localStorage.setItem("user", JSON.stringify(data.user));
      setMsg("Saved ✓"); onSaved && onSaved(data.user);
    } catch (e) { setMsg(e.message); }
  }
  return (
    <div className="flex flex-wrap items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-3 py-2 shadow-sm">
      <label className="text-xs font-medium text-slate-500">Chatbot name</label>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={30}
        className="w-28 text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 px-2 py-1.5" />
      <button onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        className="text-xs font-semibold px-3 py-1.5 rounded-full bg-gradient-to-r from-violet-600 to-teal-500 text-white">
        {theme === "dark" ? "☀ Light mode" : "🌙 Dark mode"}
      </button>
      <button onClick={save} className="text-xs font-semibold px-3 py-1.5 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-900">Save</button>
      {msg && <span className="text-xs text-teal-600">{msg}</span>}
    </div>
  );
}

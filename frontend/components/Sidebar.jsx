// Left panel: New Chat button, category picker, list of past chats, delete.
"use client";
const CATEGORIES = [
  { id: "casual", label: "Casual", emoji: "💬" },
  { id: "professional", label: "Professional", emoji: "💼" },
  { id: "creative", label: "Creative", emoji: "🎨" },
];

export default function Sidebar({ chats, activeId, category, onCategory, onNew, onOpen, onDelete, onClose, user, onLogout }) {
  return (
    <aside className="w-72 shrink-0 h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="p-4 border-b border-slate-200 dark:border-slate-800">
        <p className="text-lg font-bold bg-gradient-to-r from-violet-600 to-teal-500 bg-clip-text text-transparent">✦ Nova Chat</p>
        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user?.name} · {user?.email}</p>
        <button onClick={onNew} className="mt-3 w-full py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-teal-500 text-white text-sm font-semibold hover:opacity-90">+ New Chat</button>
        <div className="mt-3 flex gap-1.5">
          {CATEGORIES.map((c) => (
            <button key={c.id} onClick={() => onCategory(c.id)}
              className={`flex-1 py-1.5 rounded-lg text-xs font-medium ${category === c.id ? "bg-violet-600 text-white" : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"}`}>
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {chats.length === 0 && <p className="text-xs text-slate-400 text-center mt-6 px-3">No chats yet.<br />Start a new chat and ask anything!</p>}
        {chats.map((c) => (
          <div key={c.id} onClick={() => onOpen(c.id)}
            className={`group flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer text-sm ${activeId === c.id ? "bg-violet-100 dark:bg-violet-900/40 text-violet-800 dark:text-violet-100" : "hover:bg-slate-100 dark:hover:bg-slate-800"}`}>
            <span className="truncate">{c.title}</span>
            <button onClick={(e) => { e.stopPropagation(); if (confirm("Delete this chat?")) onDelete(c.id); }}
              className="hidden group-hover:block text-rose-500 text-xs shrink-0" aria-label="Delete chat">🗑</button>
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 flex gap-2">
        {user?.role === "admin" && <a href="/admin" className="flex-1 text-center text-xs font-semibold py-2 rounded-lg bg-slate-100 dark:bg-slate-800">Admin</a>}
        <button onClick={onLogout} className="flex-1 text-xs font-semibold py-2 rounded-lg bg-slate-100 dark:bg-slate-800">Log out</button>
        {onClose && <button onClick={onClose} className="md:hidden text-xs py-2 px-3 rounded-lg bg-slate-100 dark:bg-slate-800">✕</button>}
      </div>
    </aside>
  );
}

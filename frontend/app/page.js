// Main chat dashboard: sidebar + messages + input. Uses Socket.io for live
// replies, with the REST endpoint as a fallback if the socket is not connected.
"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getToken, getSavedUser, clearAuth } from "../lib/api";
import { getSocket, disconnectSocket } from "../lib/socket";
import ChatMessage from "../components/ChatMessage";
import Sidebar from "../components/Sidebar";
import SettingsPanel from "../components/SettingsPanel";

export default function ChatPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [category, setCategory] = useState("casual");
  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const bottomRef = useRef(null);

  // Dark mode is a class on <html>, driven by the user's saved theme.
  useEffect(() => { document.documentElement.classList.toggle("dark", user?.theme !== "light"); }, [user?.theme]);

  useEffect(() => {
    if (!getToken()) { router.push("/login"); return; }
    const saved = getSavedUser(); if (saved) setUser(saved);
    api("/auth/me").then((d) => { setUser(d.user); localStorage.setItem("user", JSON.stringify(d.user)); })
      .catch(() => { clearAuth(); router.push("/login"); });
    loadChats();
    const socket = getSocket(); socket.connect();
    socket.on("typing", () => setTyping(true));
    socket.on("ai_message", (d) => { setTyping(false); setMessages(d.conversation.messages); refreshListTitle(d.conversation); });
    socket.on("error_message", (d) => { setTyping(false); setError(d.message); });
    return () => { socket.off("typing"); socket.off("ai_message"); socket.off("error_message"); disconnectSocket(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, typing]);

  async function loadChats() {
    try { const d = await api("/chats"); setChats(d.conversations); } catch (e) { setError(e.message); }
  }
  function refreshListTitle(conv) {
    setChats((prev) => prev.map((c) => (c.id === conv.id ? { ...c, title: conv.title, messageCount: conv.messages.length } : c)));
  }
  async function newChat(cat) {
    try {
      const d = await api("/chats", { method: "POST", body: { category: cat || category } });
      setChats((p) => [{ id: d.conversation.id, title: d.conversation.title, category: d.conversation.category, messageCount: 0 }, ...p]);
      setActiveId(d.conversation.id); setMessages([]); setCategory(d.conversation.category); setError(""); setSidebarOpen(false);
    } catch (e) { setError(e.message); }
  }
  async function openChat(id) {
    try { const d = await api(`/chats/${id}`); setActiveId(id); setMessages(d.conversation.messages); setCategory(d.conversation.category); setError(""); setSidebarOpen(false); }
    catch (e) { setError(e.message); }
  }
  async function deleteChat(id) {
    try { await api(`/chats/${id}`, { method: "DELETE" }); setChats((p) => p.filter((c) => c.id !== id)); if (id === activeId) { setActiveId(null); setMessages([]); } }
    catch (e) { setError(e.message); }
  }
  async function send(e) {
    e.preventDefault();
    const text = input.trim(); if (!text || typing) return;
    setError(""); setInput("");
    let id = activeId;
    if (!id) { // first message: create the chat, then send into it
      try { const d = await api("/chats", { method: "POST", body: { category } }); id = d.conversation.id;
        setChats((p) => [{ id, title: d.conversation.title, category: d.conversation.category, messageCount: 0 }, ...p]); setActiveId(id);
      } catch (err) { setError(err.message); return; }
    }
    // Show the user's message at once; the AI reply arrives over the socket.
    setMessages((p) => [...p, { role: "user", content: text, _id: "tmp-" + Date.now() }]);
    setTyping(true);
    const socket = getSocket();
    if (socket.connected) {
      socket.emit("send_message", { conversationId: id, content: text });
    } else { // socket down: fall back to the normal REST endpoint
      try { const d = await api(`/chats/${id}/messages`, { method: "POST", body: { content: text } });
        setTyping(false); setMessages(d.conversation.messages); refreshListTitle(d.conversation);
      } catch (err) { setTyping(false); setError(err.message); }
    }
  }
  function logout() { clearAuth(); disconnectSocket(); router.push("/login"); }

  if (!user) return <p className="p-8 text-center text-slate-500">Loading…</p>;

  return (
    <div className="flex h-screen overflow-hidden">
      <div className={`${sidebarOpen ? "fixed inset-y-0 left-0 z-20 flex" : "hidden"} md:flex`}>
        <Sidebar chats={chats} activeId={activeId} category={category} user={user}
          onCategory={(c) => setCategory(c)}
          onNew={() => newChat()} onOpen={openChat} onDelete={deleteChat} onClose={() => setSidebarOpen(false)} onLogout={logout} />
      </div>
      <main className="flex-1 flex flex-col min-w-0">
        <header className="flex items-center gap-2 p-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <button onClick={() => setSidebarOpen(true)} className="md:hidden px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800">☰</button>
          <h1 className="font-bold text-lg truncate">{user.chatbotName} <span className="text-xs font-normal text-slate-400">· {category}</span></h1>
          <div className="ml-auto"><SettingsPanel user={user} onSaved={setUser} /></div>
        </header>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && !typing && (
            <div className="text-center mt-16">
              <p className="text-4xl">✦</p>
              <h2 className="text-2xl font-bold mt-2">Hi {user.name}, I&apos;m {user.chatbotName}!</h2>
              <p className="text-slate-500 dark:text-slate-400 mt-2 text-sm">Ask me anything — pick a category on the left and type below.</p>
              <div className="flex flex-wrap justify-center gap-2 mt-5">
                {["Tell me a joke", "Write a short professional email", "Give me a creative story idea"].map((s) => (
                  <button key={s} onClick={() => setInput(s)} className="text-xs px-3 py-2 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-violet-400">{s}</button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <ChatMessage key={m._id} message={m} conversationId={activeId} chatbotName={user.chatbotName} onRated={() => {}} />
          ))}
          {typing && (
            <div className="flex"><div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-2xl rounded-bl-sm px-4 py-3 flex gap-1.5">
              <span className="typing-dot w-2 h-2 rounded-full bg-violet-500 inline-block" />
              <span className="typing-dot w-2 h-2 rounded-full bg-violet-500 inline-block" />
              <span className="typing-dot w-2 h-2 rounded-full bg-violet-500 inline-block" />
            </div></div>
          )}
          {error && <p className="bg-rose-50 dark:bg-rose-900/30 text-rose-700 dark:text-rose-200 text-sm rounded-xl px-4 py-3">{error}</p>}
          <div ref={bottomRef} />
        </div>
        <form onSubmit={send} className="p-3 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
          <div className="flex gap-2 max-w-3xl mx-auto">
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={`Message ${user.chatbotName}…`}
              className="flex-1 rounded-full border border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-800 px-4 py-3 text-sm outline-none focus:border-violet-500" />
            <button type="submit" disabled={typing || !input.trim()}
              className="px-5 py-3 rounded-full bg-gradient-to-r from-violet-600 to-teal-500 text-white text-sm font-semibold disabled:opacity-50">Send ➤</button>
          </div>
        </form>
      </main>
    </div>
  );
}

// One chat bubble. User messages sit on the right (violet), AI replies on
// the left (white in light mode, dark card in dark mode). AI replies get
// thumbs up / down buttons and an optional feedback box.
"use client";
import { useState } from "react";
import { api } from "../lib/api";

export default function ChatMessage({ message, conversationId, chatbotName, onRated }) {
  const isUser = message.role === "user";
  const [rating, setRating] = useState(message.rating || null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedback, setFeedback] = useState(message.feedback || "");
  const [saved, setSaved] = useState(false);

  async function rate(value) {
    try {
      await api(`/chats/${conversationId}/messages/${message._id}/rate`, {
        method: "POST", body: { rating: value, feedback },
      });
      setRating(value); onRated && onRated();
    } catch (e) { alert(e.message); }
  }
  async function sendFeedback() {
    if (!rating) return alert("Please tap thumbs up or down first.");
    await rate(rating); setSaved(true); setShowFeedback(false);
  }

  return (
    <div className={`fade-up flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
        isUser
          ? "bg-gradient-to-r from-violet-600 to-teal-500 text-white rounded-br-sm"
          : "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-bl-sm"
      }`}>
        {!isUser && <p className="text-xs font-semibold text-violet-600 dark:text-teal-300 mb-1">{chatbotName}</p>}
        <p className="whitespace-pre-wrap text-sm leading-relaxed">{message.content}</p>
        {!isUser && (
          <div className="mt-2 flex items-center gap-2 text-xs">
            <button onClick={() => rate(1)} aria-label="Thumbs up" className={`px-2 py-1 rounded-full ${rating === 1 ? "bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-200" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"}`}>👍</button>
            <button onClick={() => rate(-1)} aria-label="Thumbs down" className={`px-2 py-1 rounded-full ${rating === -1 ? "bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-200" : "bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-300"}`}>👎</button>
            <button onClick={() => setShowFeedback(!showFeedback)} className="text-violet-600 dark:text-teal-300 hover:underline">Feedback</button>
            {saved && <span className="text-teal-600">Saved ✓</span>}
          </div>
        )}
        {!isUser && showFeedback && (
          <div className="mt-2">
            <textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Tell us what could be better (optional)..."
              className="w-full text-sm rounded-lg border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 p-2" rows={2} />
            <button onClick={sendFeedback} className="mt-1 text-xs font-semibold bg-violet-600 text-white px-3 py-1.5 rounded-full">Send feedback</button>
          </div>
        )}
      </div>
    </div>
  );
}

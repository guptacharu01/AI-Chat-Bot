// Talks to Gemini (Google AI Studio). The API key stays on the server only.
// Same question + same category within 10 minutes returns the cached answer
// (Day 10 of the plan: caching for repeated queries).
const CATEGORIES = {
  casual: "You are a friendly, warm chatbot. Answer in a relaxed, easy, everyday style.",
  professional: "You are a professional assistant. Answer clearly, politely and to the point, with short paragraphs or bullet points where helpful.",
  creative: "You are a creative writing partner. Answer with imagination, vivid ideas and fresh angles, but stay helpful and clear.",
};

// Small in-memory cache: key -> { reply, savedAt }. Cleared when the server restarts.
const cache = new Map();
const CACHE_MS = 10 * 60 * 1000; // 10 minutes

function cacheKey(category, history, question) {
  const last = history.slice(-6).map((m) => m.role + ": " + m.content).join("\n");
  return category + "|" + last + "|" + question;
}

async function askAI({ category, history, question, chatbotName }) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    // No fake answer: tell the user exactly what to do.
    throw new Error("GEMINI_API_KEY is not set on the server. Add it to backend/.env and restart the backend.");
  }
  const key = cacheKey(category, history, question);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.savedAt < CACHE_MS) return hit.reply;

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  // Send the category instruction + last few messages so the AI has context.
  const contents = [
    ...history.slice(-8).map((m) => ({
      role: m.role === "ai" ? "model" : "user",
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: question }] },
  ];
  const system = (CATEGORIES[category] || CATEGORIES.casual) +
    ` Your name is ${chatbotName || "Nova"}. If the user asks your name, say that.`;

  // 30 second timeout: if Gemini is slow, we fail with a clear message.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30000);
  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ system_instruction: { parts: [{ text: system }] }, contents }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err.name === "AbortError") throw new Error("AI took too long to reply. Please try again.");
    throw new Error("Could not reach the AI service. Check your internet and try again.");
  } finally {
    clearTimeout(timer);
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error && data.error.message ? data.error.message : "AI service error";
    throw new Error("AI service error: " + msg);
  }
  const reply = data.candidates && data.candidates[0] && data.candidates[0].content &&
    data.candidates[0].content.parts && data.candidates[0].content.parts[0] &&
    data.candidates[0].content.parts[0].text;
  if (!reply) throw new Error("AI returned an empty reply. Please try again.");
  cache.set(key, { reply, savedAt: Date.now() });
  return reply;
}

module.exports = { askAI, CATEGORIES };

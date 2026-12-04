// Conversations: list, create, open, send a message, rate a reply, delete.
// Every query includes userId, so a user can only ever see their own chats.
const express = require("express");
const Conversation = require("../models/Conversation");
const { auth } = require("../middleware/auth");
const { askAI } = require("../services/ai");

const router = express.Router();
router.use(auth);

// Shared helper: save the user's message, ask Gemini, save + return the reply.
// Used by the REST endpoint here and by Socket.io in server.js.
async function sendMessage(conversation, user, text) {
  const clean = text.trim();
  conversation.messages.push({ role: "user", content: clean });
  if (conversation.messages.length === 1) {
    conversation.title = clean.slice(0, 60); // title = first message
  }
  await conversation.save();
  const history = conversation.messages.slice(0, -1);
  const reply = await askAI({ category: conversation.category, history,
                              question: clean, chatbotName: user.chatbotName });
  conversation.messages.push({ role: "ai", content: reply });
  await conversation.save();
  return reply;
}

// List my conversations (newest first, without the full message list).
router.get("/", async (req, res) => {
  const chats = await Conversation.find({ userId: req.user._id })
    .sort({ updatedAt: -1 }).select("title category updatedAt messages");
  res.json({ conversations: chats.map((c) => ({
    id: c._id, title: c.title, category: c.category, updatedAt: c.updatedAt,
    messageCount: c.messages.length,
  })) });
});

// Start a new conversation (category: casual / professional / creative).
router.post("/", async (req, res) => {
  const { category } = req.body || {};
  if (category && !["casual", "professional", "creative"].includes(category))
    return res.status(400).json({ message: "Category must be casual, professional or creative." });
  const chat = await Conversation.create({ userId: req.user._id, category: category || "casual" });
  res.status(201).json({ conversation: { id: chat._id, title: chat.title, category: chat.category, messages: [] } });
});

// Open one conversation with all its messages.
router.get("/:id", async (req, res) => {
  const chat = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
  if (!chat) return res.status(404).json({ message: "Chat not found." });
  res.json({ conversation: { id: chat._id, title: chat.title, category: chat.category, messages: chat.messages } });
});

// Send a message (REST fallback — the chat page normally uses Socket.io).
router.post("/:id/messages", async (req, res) => {
  try {
    const { content } = req.body || {};
    if (!content || !content.trim()) return res.status(400).json({ message: "Please type a message first." });
    if (content.length > 4000) return res.status(400).json({ message: "Message is too long (max 4000 characters)." });
    const chat = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
    if (!chat) return res.status(404).json({ message: "Chat not found." });
    const reply = await sendMessage(chat, req.user, content);
    res.json({ reply, conversation: { id: chat._id, title: chat.title, messages: chat.messages } });
  } catch (err) {
    // The user's message is already saved, so it is not lost — only the reply failed.
    res.status(502).json({ message: err.message || "AI reply failed. Your message was saved — please try sending again." });
  }
});

// Rate an AI reply (thumbs up = 1, thumbs down = -1) with optional short feedback.
router.post("/:id/messages/:messageId/rate", async (req, res) => {
  const { rating, feedback } = req.body || {};
  if (![1, -1].includes(rating)) return res.status(400).json({ message: "Rating must be 1 (up) or -1 (down)." });
  if (feedback && feedback.length > 500) return res.status(400).json({ message: "Feedback must be under 500 characters." });
  const chat = await Conversation.findOne({ _id: req.params.id, userId: req.user._id });
  if (!chat) return res.status(404).json({ message: "Chat not found." });
  const msg = chat.messages.id(req.params.messageId);
  if (!msg || msg.role !== "ai") return res.status(404).json({ message: "AI message not found." });
  msg.rating = rating;
  if (feedback !== undefined) msg.feedback = feedback;
  await chat.save();
  res.json({ message: "Thanks for your feedback!" });
});

// Delete a conversation.
router.delete("/:id", async (req, res) => {
  const chat = await Conversation.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!chat) return res.status(404).json({ message: "Chat not found." });
  res.json({ message: "Chat deleted." });
});

module.exports = router;
module.exports.sendMessage = sendMessage;

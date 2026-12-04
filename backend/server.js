// Entry point: Express API + Socket.io real-time chat + MongoDB.
require("dotenv").config();
const express = require("express");
const http = require("http");
const cors = require("cors");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");
const connectDB = require("./config/db");
const User = require("./models/User");
const Conversation = require("./models/Conversation");
const { sendMessage } = require("./routes/chats");

const app = express();
const server = http.createServer(app);

// Only the frontend URL from .env may call this API from a browser.
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:3000" }));
app.use(helmet());
app.use(express.json({ limit: "100kb" }));

// Rate limits: stop one person hammering login or the AI (Day 6 of the plan).
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 20, message: { message: "Too many attempts. Please wait 15 minutes." } });
const chatLimiter = rateLimit({ windowMs: 60 * 1000, max: 30, message: { message: "You are sending messages too fast. Please wait a moment." } });
app.use("/api/auth", authLimiter);
app.use("/api/chats", chatLimiter);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/chats", require("./routes/chats"));
app.use("/api/admin", require("./routes/admin"));

// Any other /api path: a clear JSON 404, not an HTML page.
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found." }));

// ---- Socket.io: live chat without refreshing the page ----
// The client connects with its JWT token, then emits "send_message".
// The server saves the message, asks Gemini, saves the reply and emits
// "ai_message" back — plus "typing" while the AI is thinking.
const io = new Server(server, { cors: { origin: process.env.CLIENT_URL || "http://localhost:3000" } });

io.use(async (socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    if (!token) return next(new Error("No token. Please log in."));
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return next(new Error("User not found. Please log in again."));
    socket.user = user;
    next();
  } catch (err) { next(new Error("Session expired. Please log in again.")); }
});

io.on("connection", (socket) => {
  socket.on("send_message", async ({ conversationId, content }) => {
    try {
      if (!content || !content.trim()) return socket.emit("error_message", { message: "Please type a message first." });
      const chat = await Conversation.findOne({ _id: conversationId, userId: socket.user._id });
      if (!chat) return socket.emit("error_message", { message: "Chat not found." });
      socket.emit("typing", { conversationId }); // show the typing dots
      const reply = await sendMessage(chat, socket.user, content);
      socket.emit("ai_message", { conversationId, reply,
        conversation: { id: chat._id, title: chat.title, messages: chat.messages } });
    } catch (err) {
      socket.emit("error_message", { message: err.message || "AI reply failed. Your message was saved — please try again." });
    }
  });
});

const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  server.listen(PORT, () => console.log(`Backend running on http://localhost:${PORT}`));
}).catch((err) => { console.error("MongoDB connection failed:", err.message); process.exit(1); });

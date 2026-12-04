// One chat thread. Each message is stored inside it, with an optional
// thumbs up/down rating and short feedback on AI replies.
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ["user", "ai"], required: true },
    content: { type: String, required: true },
    rating: { type: Number, enum: [-1, 1], default: null }, // -1 = down, 1 = up
    feedback: { type: String, default: "", maxlength: 500 },
  },
  { timestamps: true }
);

const conversationSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    title: { type: String, default: "New chat", maxlength: 100 },
    category: { type: String, enum: ["casual", "professional", "creative"], default: "casual" },
    messages: [messageSchema],
  },
  { timestamps: true }
);

// Newest chats first, per user — this is the main query the app runs.
conversationSchema.index({ userId: 1, updatedAt: -1 });

module.exports = mongoose.model("Conversation", conversationSchema);

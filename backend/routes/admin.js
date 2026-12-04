// GET /api/admin/stats — admin only. Simple usage numbers for the dashboard.
const express = require("express");
const User = require("../models/User");
const Conversation = require("../models/Conversation");
const { auth, adminOnly } = require("../middleware/auth");

const router = express.Router();
router.use(auth, adminOnly);

router.get("/stats", async (req, res) => {
  try {
    const [totalUsers, conversations] = await Promise.all([
      User.countDocuments(),
      Conversation.find().select("category messages"),
    ]);
    let totalMessages = 0, totalAi = 0, rated = 0, ratingSum = 0;
    const perCategory = { casual: 0, professional: 0, creative: 0 };
    for (const c of conversations) {
      perCategory[c.category] = (perCategory[c.category] || 0) + c.messages.length;
      for (const m of c.messages) {
        totalMessages++;
        if (m.role === "ai") {
          totalAi++;
          if (m.rating) { rated++; ratingSum += m.rating; }
        }
      }
    }
    const recentUsers = await User.find().sort({ createdAt: -1 }).limit(5).select("name email role createdAt");
    res.json({
      totalUsers, totalConversations: conversations.length, totalMessages, totalAiMessages: totalAi,
      ratedMessages: rated,
      // Average rating on a -1..1 scale, shown as a percentage of "up" votes on the page.
      averageRating: rated ? Number((ratingSum / rated).toFixed(2)) : null,
      messagesPerCategory: perCategory,
      recentUsers,
    });
  } catch (err) { res.status(500).json({ message: "Could not load admin stats." }); }
});

module.exports = router;

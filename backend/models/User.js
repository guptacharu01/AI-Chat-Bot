// One user account. Settings (chatbot name + theme) live here so they
// follow the user to any device after login.
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    chatbotName: { type: String, default: "Nova", trim: true, maxlength: 30 },
    theme: { type: String, enum: ["light", "dark"], default: "dark" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", userSchema);

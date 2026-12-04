// Connects to MongoDB. The connection string comes from .env (MONGODB_URI).
const mongoose = require("mongoose");

async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    // Fail loudly at startup so Charu knows exactly what is missing.
    console.error("ERROR: MONGODB_URI is not set. Copy .env.example to .env and set it.");
    process.exit(1);
  }
  await mongoose.connect(uri);
  console.log("MongoDB connected");
}

module.exports = connectDB;

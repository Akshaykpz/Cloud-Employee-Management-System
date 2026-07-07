import mongoose from "mongoose";
import dns from "node:dns";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

export const connectDB = async () => {
  try {
    console.log("Connecting to:", process.env.MONGO_URI);

    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
    });
 
    console.log("✅ MongoDB Connected Successfully");
  } catch (err) {
    console.error("❌ Full Error:");
    console.error(err);
    throw err;
  }
};
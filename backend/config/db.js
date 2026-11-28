import mongoose from "mongoose";
import Order from "../src/models/Order.js";

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    // Rebuild Order indexes (fixes unique null clash on razorpayPaymentId)
    await Order.syncIndexes();
    console.log("DB connected");
  } catch (error) {
    console.error("DB connection failed:", error.message);
    process.exit(1);
  }
};

export default connectDB;

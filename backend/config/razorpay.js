import Razorpay from "razorpay";

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (!keyId || !keySecret) {
  throw new Error(
    "Missing Razorpay credentials. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env"
  );
}

const razorpay = new Razorpay({
  key_id: keyId,
  key_secret: keySecret,
});

export const razorpayConfig = {
  keyId,
  keySecret,
  webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || "",
  currency: process.env.RAZORPAY_CURRENCY || "INR",
};

export default razorpay;

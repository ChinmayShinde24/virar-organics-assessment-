import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true },
    line2: { type: String, required: true, trim: true },
    line3: { type: String, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: [3, "Name must be more than 2 characters"],
      validate: {
        validator: (value) => /^[A-Za-z]/.test(value),
        message: "Name cannot start with a special character or number",
      },
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email"],
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      match: [/^\d{10}$/, "Phone must be exactly 10 digits"],
    },
    password: {
      type: String,
      required: true,
      select: false,
      minlength: [6, "Password must be more than 5 characters"],
    },
    role: {
      type: String,
      enum: ["customer", "admin", "sales_executive"],
      default: "customer",
    },
    address: {
      type: addressSchema,
      default: undefined,
    },
    profileImage: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

const User = mongoose.model("User", userSchema);

export default User;

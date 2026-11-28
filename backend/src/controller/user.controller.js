import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import {
  createUserSchema,
  loginUserSchema,
  createAdminSchema,
  createSalesSchema,
  updateProfileSchema,
} from "../types/users.js";
import { uploadToCloudinary } from "../helpers/cloudinary.js";
import { upload, parseFormData } from "../helpers/multer.js";
import { normalizeFormBody } from "../helpers/formData.js";

const formatZodError = (error) =>
  error.issues.map((issue) => issue.message).join(", ");

const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  address: user.address,
  profileImage: user.profileImage || "",
});


const isProd = process.env.NODE_ENV === "production";
// Cross-site SPA (Vercel) calling API (Render) needs SameSite=None; Secure.
// Force via CROSS_SITE_COOKIES=true if NODE_ENV is not production on the host.
const crossSiteCookies =
  isProd || process.env.CROSS_SITE_COOKIES === "true";

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: crossSiteCookies,
  sameSite: crossSiteCookies ? "none" : "lax",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  // CHIPS: helps Chrome keep third-party cookies for this top-level site
  ...(crossSiteCookies ? { partitioned: true } : {}),
};

const setAuthCookies = (res, userId, role) => {
  const token = jwt.sign(
    { userId, role },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );

  res.cookie("token", token, COOKIE_OPTIONS);
  res.cookie("_id", String(userId), COOKIE_OPTIONS);
  res.cookie("role", role, COOKIE_OPTIONS);

  return token;
};

const clearAuthCookies = (res) => {
  const clearOptions = {
    httpOnly: true,
    secure: crossSiteCookies,
    sameSite: crossSiteCookies ? "none" : "lax",
    path: "/",
    ...(crossSiteCookies ? { partitioned: true } : {}),
  };

  res.clearCookie("token", clearOptions);
  res.clearCookie("_id", clearOptions);
  res.clearCookie("role", clearOptions);
};

export const createAccount = async (req, res) => {
  try {
    const parsed = createUserSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { name, email, phone, password, address } = parsed.data;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "customer",
      ...(address && { address }),
    });

    const token = setAuthCookies(res, user._id, user.role);

    return res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create account",
      error: error.message,
    });
  }
};

export const createAdmin = async (req, res) => {
  try {
    const parsed = createAdminSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { name, email, phone, password, address, adminSecret } = parsed.data;

    if (adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: "Invalid admin secret",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "admin",
      ...(address && { address }),
    });

    return res.status(201).json({
      success: true,
      message: "Admin created successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create admin",
      error: error.message,
    });
  }
};

export const createSalesExecutive = async (req, res) => {
  try {
    const parsed = createSalesSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { name, email, phone, password, address, adminSecret } = parsed.data;

    if (adminSecret !== process.env.ADMIN_SECRET) {
      return res.status(403).json({
        success: false,
        message: "Invalid admin secret",
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phone,
      password: hashedPassword,
      role: "sales_executive",
      ...(address && { address }),
    });

    return res.status(201).json({
      success: true,
      message: "Sales executive created successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
      },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "User already exists with this email",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to create sales executive",
      error: error.message,
    });
  }
};

export const getMe = async (req, res) => {
  try {
    return res.status(200).json({
      success: true,
      user: toPublicUser(req.user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch user",
      error: error.message,
    });
  }
};

export const updateProfile = async (req, res) => {
  try {
    await parseFormData(upload.single("profileImage"))(req, res);

    const body = normalizeFormBody(req.body);
    const parsed = updateProfileSchema.safeParse(body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (parsed.data.email !== undefined) {
      const emailTaken = await User.findOne({
        email: parsed.data.email,
        _id: { $ne: user._id },
      });

      if (emailTaken) {
        return res.status(409).json({
          success: false,
          message: "Email already in use",
        });
      }

      user.email = parsed.data.email;
    }

    if (parsed.data.name !== undefined) user.name = parsed.data.name;
    if (parsed.data.phone !== undefined) user.phone = parsed.data.phone;
    if (parsed.data.address !== undefined) user.address = parsed.data.address;

    if (req.file) {
      const uploaded = await uploadToCloudinary(req.file.buffer);
      user.profileImage = uploaded.url;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: toPublicUser(user),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already in use",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to update profile",
      error: error.message,
    });
  }
};

export const logout = async (req, res) => {
  try {
    clearAuthCookies(res);

    return res.status(200).json({
      success: true,
      message: "Logged out successfully",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to logout",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const parsed = loginUserSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: formatZodError(parsed.error),
      });
    }

    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = setAuthCookies(res, user._id, user.role);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        address: user.address,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to login",
      error: error.message,
    });
  }
};

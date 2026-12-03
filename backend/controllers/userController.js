import userModel from "../models/userModel.js"
import crypto from "crypto"
import {
  getGmailAuthUrl,
  handleGmailCallback,
  isGoogleOAuthConfigured,
} from "../utils/gmailService.js"
import bcrypt from "bcrypt"
import validator from "validator"
import jwt from "jsonwebtoken"
import { sendWelcomeMessage } from "../utils/whatsapp.js"
import { sendMail } from "../helpers/sendMail.js"
import { welcomeMessage } from "../helpers/welcomeMassage.js"


// Create JWT token
const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key";
const TOKEN_EXPIRE_TIME = "24h"; // Token expiration time

export const createToken = (userId) =>
  jwt.sign({ id: userId }, JWT_SECRET, { expiresIn: TOKEN_EXPIRE_TIME });

// ======================= Register a user =======================
export async function registerUser(req, res) {
  const { name, email, password, phone } = req.body;

  if (!name || !email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Please fill all the fields" });
  }

  if (!validator.isEmail(email)) {
    return res
      .status(400)
      .json({ success: false, message: "Please enter a valid email" });
  }

  if (password.length < 8) {
    return res.status(400).json({
      success: false,
      message: "Password must be at least 8 characters",
    });
  }

  try {
    const existingUser = await userModel.findOne({ email });
    if (existingUser) {
      return res
        .status(400)
        .json({ success: false, message: "Email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const newUser = new userModel({
      name,
      email,
      password: hashedPassword,
      phone
    });

    await newUser.save();

    sendMail(email,`Thanks for registering with us, ${name}`, "",welcomeMessage(name));

    const token = createToken(newUser._id);
    res.status(201).json({
      success: true,
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone
      },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}
// ======================= Login a user =======================
export async function loginUser(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res
      .status(400)
      .json({ success: false, message: "Please fill all the fields" });
  }

  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password" });
    }

    const token = createToken(user._id);

    res.status(200).json({
      success: true,
      token,
      user: { id: user._id, name: user.name, email: user.email, phone: user.phone },
    });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Get user profile =======================
export async function getUserProfile(req, res) {
  try {
    const user = await userModel.findById(req.user.id).select("-password");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Update user profile =======================
export async function updateUserProfile(req, res) {
  const { name, email, phone } = req.body;

  if (!name || !email) {
    return res
      .status(400)
      .json({ success: false, message: "Please fill all the fields" });
  }

  if (!validator.isEmail(email)) {
    return res
      .status(400)
      .json({ success: false, message: "Please enter a valid email" });
  }

  try {
    const exists = await userModel.findOne({
      email,
      _id: { $ne: req.user.id },
    });
    if (exists) {
      return res
        .status(409)
        .json({ success: false, message: "Email already exists" });
    }

    const updateData = { name, email };
    if (phone !== undefined) updateData.phone = phone;

    const updatedUser = await userModel.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true, select: "name email phone" }
    );

    res.json({ success: true, user: updatedUser });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Change user password =======================
export async function updatePassword(req, res) {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res
      .status(400)
      .json({ success: false, message: "Please fill all the fields" });
  }

  if (newPassword.length < 8) {
    return res.status(400).json({
      success: false,
      message: "New password must be at least 8 characters",
    });
  }

  try {
    const user = await userModel.findById(req.user.id).select("password");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    const match = await bcrypt.compare(currentPassword, user.password);
    if (!match) {
      return res
        .status(401)
        .json({ success: false, message: "Current password is incorrect" });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();

    res
      .status(200)
      .json({ success: true, message: "Password updated successfully" });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Get current user =======================
export async function getCurrentUser(req, res) {
  try {
    const user = await userModel.findById(req.user.id).select("-password");
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }
    res.status(200).json({ success: true, user });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Google OAuth =======================
export function googleAuth(req, res, next) {
  passport.authenticate('google', { scope: ['profile', 'email'] })(req, res, next);
}

export function googleAuthCallback(req, res, next) {
  passport.authenticate('google', { failureRedirect: '/login', session: true }, (err, user) => {
    if (err || !user) {
      return res.redirect('/login');
    }
    req.logIn(user, (err) => {
      if (err) {
        return res.redirect('/login');
      }
      // Create JWT token for the user
      const token = createToken(user._id);
      // Redirect to frontend with token as query param or set cookie
      res.redirect(`${process.env.FRONTEND_URL || 'http://localhost:3000'}/?token=${token}`);
    });
  })(req, res, next);
}

// ======================= Email Webhook Token =======================
export async function getWebhookToken(req, res) {
  try {
    const user = await userModel.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (!user.emailWebhookToken) {
      user.emailWebhookToken = crypto.randomBytes(24).toString("hex");
      await user.save();
    }
    res.status(200).json({ success: true, webhookToken: user.emailWebhookToken });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function regenerateWebhookToken(req, res) {
  try {
    const token = crypto.randomBytes(24).toString("hex");
    const user = await userModel.findByIdAndUpdate(
      req.user._id || req.user.id,
      { emailWebhookToken: token },
      { new: true }
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.status(200).json({ success: true, webhookToken: user.emailWebhookToken });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Gmail OAuth Sync =======================
export async function gmailConnectUrl(req, res) {
  try {
    const frontendOrigin = req.query.origin || req.headers.origin || "";
    const url = getGmailAuthUrl(req.user._id || req.user.id, req, frontendOrigin);
    res.status(200).json({ success: true, url });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
}

export async function gmailOAuthCallback(req, res) {
  try {
    const { code, state, error } = req.query;
    if (error || !code || !state) {
      return res.redirect(
        `${process.env.FRONTEND_URL || "https://trackerprojectt.netlify.app"}/expenses?gmail=error`
      );
    }
    const redirectUrl = await handleGmailCallback(code, state, req);
    res.redirect(redirectUrl);
  } catch (err) {
    console.error("Gmail OAuth callback error:", err.message);
    res.redirect(
      `${process.env.FRONTEND_URL || "https://trackerprojectt.netlify.app"}/expenses?gmail=error`
    );
  }
}

export async function getGmailStatus(req, res) {
  try {
    const user = await userModel.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.status(200).json({
      success: true,
      configured: isGoogleOAuthConfigured(),
      connected: Boolean(user.gmailSync?.connected),
      email: user.gmailSync?.email || "",
      lastSyncedAt: user.gmailSync?.lastSyncedAt || null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function disconnectGmail(req, res) {
  try {
    await userModel.findByIdAndUpdate(req.user._id || req.user.id, {
      gmailSync: {
        connected: false,
        email: "",
        accessToken: "",
        refreshToken: "",
        tokenExpiry: null,
        lastSyncedAt: null,
      },
    });
    res.status(200).json({ success: true, message: "Gmail disconnected" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

// ======================= Monthly Budgets =======================
export async function getMonthlyBudgets(req, res) {
  try {
    const user = await userModel.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const budgets = user.monthlyBudgets
      ? Object.fromEntries(user.monthlyBudgets)
      : {};
    res.status(200).json({ success: true, budgets });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

export async function setMonthlyBudget(req, res) {
  try {
    const { month, amount } = req.body;
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({
        success: false,
        message: "Valid month (YYYY-MM) is required",
      });
    }
    const num = Number(amount);
    if (Number.isNaN(num) || num < 0) {
      return res.status(400).json({
        success: false,
        message: "Budget amount must be 0 or greater",
      });
    }

    const user = await userModel.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    if (!user.monthlyBudgets) {
      user.monthlyBudgets = new Map();
    }
    user.monthlyBudgets.set(month, num);
    await user.save();

    res.status(200).json({
      success: true,
      budgets: Object.fromEntries(user.monthlyBudgets),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Internal server error" });
  }
}

import axios from "axios";
import jwt from "jsonwebtoken";
import User from "../models/userModel.js";
import Expense from "../middleware/expenseModel.js";
import { parseBankDebitEmail } from "./bankEmailParser.js";

const JWT_SECRET = process.env.JWT_SECRET || "your_jwt_secret_key";

export const isGoogleOAuthConfigured = () => {
  const id = process.env.GOOGLE_CLIENT_ID || "";
  const secret = process.env.GOOGLE_CLIENT_SECRET || "";
  return (
    Boolean(id && secret) &&
    !id.includes("your_google_client_id") &&
    !secret.includes("your_google_client_secret")
  );
};

const getRedirectUri = (req) => {
  if (process.env.GOOGLE_GMAIL_REDIRECT_URI) {
    return process.env.GOOGLE_GMAIL_REDIRECT_URI;
  }
  const proto = req.headers["x-forwarded-proto"] || req.protocol || "http";
  const host = req.get("host");
  return `${proto}://${host}/api/user/gmail/callback`;
};

export const getGmailAuthUrl = (userId, req, frontendOrigin) => {
  if (!isGoogleOAuthConfigured()) {
    throw new Error(
      "Google OAuth credentials (GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET) are not configured on the server."
    );
  }

  const redirectUri = getRedirectUri(req);
  const state = jwt.sign(
    { userId: String(userId), frontendOrigin: frontendOrigin || "" },
    JWT_SECRET,
    { expiresIn: "15m" }
  );

  const params = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri,
    response_type: "code",
    scope:
      "https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/userinfo.email",
    access_type: "offline",
    prompt: "consent",
    state,
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

export const handleGmailCallback = async (code, state, req) => {
  const decoded = jwt.verify(state, JWT_SECRET);
  const { userId, frontendOrigin } = decoded;

  const redirectUri = getRedirectUri(req);
  const tokenRes = await axios.post(
    "https://oauth2.googleapis.com/token",
    new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }).toString(),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );

  const { access_token, refresh_token, expires_in } = tokenRes.data;

  const profileRes = await axios.get(
    "https://www.googleapis.com/oauth2/v2/userinfo",
    { headers: { Authorization: `Bearer ${access_token}` } }
  );

  const user = await User.findById(userId);
  if (!user) throw new Error("User not found");

  user.gmailSync = {
    connected: true,
    email: profileRes.data.email || user.email,
    accessToken: access_token,
    refreshToken: refresh_token || user.gmailSync?.refreshToken || "",
    tokenExpiry: new Date(Date.now() + (expires_in || 3600) * 1000),
    lastSyncedAt: user.gmailSync?.lastSyncedAt || null,
  };
  await user.save();

  const targetBase =
    frontendOrigin ||
    process.env.FRONTEND_URL ||
    "https://trackerprojectt.netlify.app";
  return `${targetBase.replace(/\/+$/, "")}/expenses?gmail=connected`;
};

const getValidAccessToken = async (user) => {
  if (!user?.gmailSync?.connected) {
    throw new Error("Gmail is not connected");
  }

  const expiry = user.gmailSync.tokenExpiry
    ? new Date(user.gmailSync.tokenExpiry).getTime()
    : 0;

  if (user.gmailSync.accessToken && expiry > Date.now() + 60_000) {
    return user.gmailSync.accessToken;
  }

  if (!user.gmailSync.refreshToken) {
    throw new Error("Gmail refresh token missing. Please reconnect Gmail.");
  }

  const res = await axios.post(
    "https://oauth2.googleapis.com/token",
    new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID,
      client_secret: process.env.GOOGLE_CLIENT_SECRET,
      refresh_token: user.gmailSync.refreshToken,
      grant_type: "refresh_token",
    }).toString(),
    { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
  );

  user.gmailSync.accessToken = res.data.access_token;
  user.gmailSync.tokenExpiry = new Date(
    Date.now() + (res.data.expires_in || 3600) * 1000
  );
  await user.save();

  return user.gmailSync.accessToken;
};

const decodeBase64Url = (str = "") => {
  const normalized = str.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(normalized, "base64").toString("utf8");
};

const stripHtml = (html = "") =>
  html
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

const extractPlainText = (payload) => {
  if (!payload) return "";
  let plain = "";
  let html = "";

  const walk = (node) => {
    if (!node) return;
    if (node.mimeType === "text/plain" && node.body?.data) {
      plain += " " + decodeBase64Url(node.body.data);
    } else if (node.mimeType === "text/html" && node.body?.data) {
      html += " " + stripHtml(decodeBase64Url(node.body.data));
    } else if (Array.isArray(node.parts)) {
      node.parts.forEach(walk);
    } else if (node.body?.data) {
      html += " " + stripHtml(decodeBase64Url(node.body.data));
    }
  };

  walk(payload);
  const combined = (plain.trim() || html.trim()).replace(/\s+/g, " ").trim();
  return combined;
};

export const syncUserGmailExpenses = async (user) => {
  const accessToken = await getValidAccessToken(user);
  const query =
    '(debited OR debit OR "spent on" OR spent OR paid OR UPI OR withdrawn OR purchase OR "Rs." OR INR) -category:promotions -category:social -category:forums -in:spam -in:trash newer_than:31d';

  const messages = [];
  let pageToken = undefined;

  do {
    const listRes = await axios.get(
      "https://gmail.googleapis.com/gmail/v1/users/me/messages",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        params: {
          q: query,
          maxResults: 500, // Gmail API max per page is 500
          ...(pageToken ? { pageToken } : {}),
        },
      }
    );

    if (Array.isArray(listRes.data.messages)) {
      messages.push(...listRes.data.messages);
    }
    pageToken = listRes.data.nextPageToken;
  } while (pageToken && messages.length < 1000);

  const targetMessages = messages.slice(0, 1000);
  const existingDocs = await Expense.find({
    owner: user._id,
    externalId: { $in: targetMessages.map((m) => m.id) },
  }).select("externalId");
  const existingSet = new Set(existingDocs.map((d) => d.externalId));

  let importedCount = 0;

  for (const m of targetMessages) {
    if (existingSet.has(m.id)) continue;

    const msgRes = await axios.get(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );

    const labels = msgRes.data.labelIds || [];
    if (
      labels.includes("CATEGORY_PROMOTIONS") ||
      labels.includes("CATEGORY_SOCIAL") ||
      labels.includes("CATEGORY_FORUMS") ||
      labels.includes("SPAM")
    ) {
      continue;
    }

    const headers = msgRes.data.payload?.headers || [];
    const subject =
      headers.find((h) => h.name.toLowerCase() === "subject")?.value || "";
    const dateHeader =
      headers.find((h) => h.name.toLowerCase() === "date")?.value || null;
    const extracted = extractPlainText(msgRes.data.payload);
    const snippet = msgRes.data.snippet || "";
    const body = (extracted || snippet).slice(0, 2500);

    const parsed = await parseBankDebitEmail({
      subject,
      body,
      date: dateHeader,
    });

    if (parsed.isDebit && parsed.amount > 0) {
      await Expense.create({
        amount: parsed.amount,
        category: parsed.category,
        note: parsed.note,
        date: parsed.date || new Date(),
        owner: user._id,
        source: "email",
        externalId: m.id,
      });
      importedCount++;
    }
  }

  user.gmailSync.lastSyncedAt = new Date();
  await user.save();

  return { scanned: targetMessages.length, imported: importedCount };
};

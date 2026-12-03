import Expense from "../middleware/expenseModel.js";
import User from "../models/userModel.js";
import { parseBankDebitEmail } from "../utils/bankEmailParser.js";
import { syncUserGmailExpenses } from "../utils/gmailService.js";

export async function createExpense(req, res) {
  try {
    const { amount, date, note, category } = req.body;
    if (!amount || Number(amount) <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Amount must be greater than zero" });
    }
    const expense = new Expense({
      amount: Number(amount),
      date: date ? new Date(date) : new Date(),
      note: note || "",
      category: category || "Other",
      owner: req.user._id,
    });
    const saved = await expense.save();
    res.status(201).json({ success: true, expense: saved });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

export const getExpenses = async (req, res) => {
  try {
    const { category, startDate, endDate } = req.query;
    const filter = { owner: req.user._id };
    if (category) {
      filter.category = category;
    }
    if (startDate || endDate) {
      filter.date = {};
      if (startDate) filter.date.$gte = new Date(startDate);
      if (endDate) filter.date.$lte = new Date(endDate);
    }
    const expenses = await Expense.find(filter).sort({ date: -1 });
    res.status(200).json({ success: true, expenses });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getExpenseById = async (req, res) => {
  try {
    const expense = await Expense.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!expense) {
      return res
        .status(404)
        .json({ success: false, message: "Expense not found" });
    }
    res.status(200).json({ success: true, expense });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const updateExpense = async (req, res) => {
  try {
    const data = { ...req.body };
    if (data.amount !== undefined && Number(data.amount) <= 0) {
      return res
        .status(400)
        .json({ success: false, message: "Amount must be greater than zero" });
    }
    if (data.amount !== undefined) data.amount = Number(data.amount);
    if (data.date) data.date = new Date(data.date);

    const updated = await Expense.findOneAndUpdate(
      { _id: req.params.id, owner: req.user._id },
      data,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res
        .status(404)
        .json({ success: false, message: "Expense not found" });
    }
    res.status(200).json({ success: true, expense: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const deleteExpense = async (req, res) => {
  try {
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id,
    });
    if (!deleted) {
      return res
        .status(404)
        .json({ success: false, message: "Expense not found" });
    }
    res
      .status(200)
      .json({ success: true, message: "Expense deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export const getSummary = async (req, res) => {
  try {
    const ownerId = req.user._id;
    const summary = await Expense.aggregate([
      { $match: { owner: ownerId } },
      {
        $facet: {
          totalSpent: [{ $group: { _id: null, total: { $sum: "$amount" } } }],
          byCategory: [
            { $group: { _id: "$category", total: { $sum: "$amount" } } },
            { $sort: { total: -1 } },
          ],
          byMonth: [
            {
              $group: {
                _id: {
                  year: { $year: "$date" },
                  month: { $month: "$date" },
                },
                total: { $sum: "$amount" },
              },
            },
            { $sort: { "_id.year": 1, "_id.month": 1 } },
          ],
        },
      },
    ]);
    res.status(200).json({ success: true, summary: summary[0] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const processAndSaveEmailExpense = async ({
  ownerId,
  subject,
  body,
  date,
  messageId,
}) => {
  if (messageId) {
    const existing = await Expense.findOne({
      owner: ownerId,
      externalId: messageId,
    });
    if (existing) {
      return {
        skipped: true,
        reason: "Duplicate email already imported",
        expense: existing,
      };
    }
  }

  const parsed = await parseBankDebitEmail({ subject, body, date });
  if (!parsed.isDebit || !parsed.amount) {
    return {
      skipped: true,
      reason: "No bank debit transaction detected in this email",
    };
  }

  const expense = new Expense({
    amount: parsed.amount,
    category: parsed.category,
    note: parsed.note,
    date: parsed.date || new Date(),
    owner: ownerId,
    source: "email",
    externalId: messageId || null,
  });

  const saved = await expense.save();
  return { skipped: false, expense: saved };
};

// Authenticated UI import (paste bank email/SMS)
export const importExpenseFromEmail = async (req, res) => {
  try {
    const { subject = "", body = "", date = null, messageId = null } = req.body;
    if (!subject.trim() && !body.trim()) {
      return res.status(400).json({
        success: false,
        message: "Please paste the bank email or SMS text",
      });
    }

    const result = await processAndSaveEmailExpense({
      ownerId: req.user._id,
      subject,
      body,
      date,
      messageId,
    });

    if (result.skipped) {
      return res.status(200).json({
        success: true,
        skipped: true,
        message: result.reason,
        expense: result.expense || null,
      });
    }

    res.status(201).json({
      success: true,
      skipped: false,
      message: "Bank debit extracted and added to expenses",
      expense: result.expense,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Webhook endpoint for Google Apps Script (authenticated via user's emailWebhookToken)
export const webhookImportExpense = async (req, res) => {
  try {
    const token =
      req.query.token ||
      req.headers["x-webhook-token"] ||
      req.body?.token;

    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Webhook token is required" });
    }

    const user = await User.findOne({ emailWebhookToken: token });
    if (!user) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid webhook token" });
    }

    const { subject = "", body = "", date = null, messageId = null } = req.body;
    const result = await processAndSaveEmailExpense({
      ownerId: user._id,
      subject,
      body,
      date,
      messageId,
    });

    res.status(result.skipped ? 200 : 201).json({
      success: true,
      skipped: result.skipped,
      message: result.skipped
        ? result.reason
        : "Expense auto-imported from bank email",
      expense: result.expense || null,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Sync expenses via connected Gmail OAuth
export const syncGmailExpenses = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user || !user.gmailSync?.connected) {
      return res.status(400).json({
        success: false,
        message: "Gmail is not connected. Please connect your Gmail first.",
      });
    }

    const result = await syncUserGmailExpenses(user);
    res.status(200).json({
      success: true,
      ...result,
      message: `Scanned ${result.scanned} emails, imported ${result.imported} new debit(s).`,
    });
  } catch (error) {
    console.error("Gmail sync error:", error.message);
    res.status(500).json({ success: false, message: error.message });
  }
};

import express from "express";
import authMiddleware from "../middleware/auth.js";
import {
  getExpenses,
  createExpense,
  getExpenseById,
  updateExpense,
  deleteExpense,
  getSummary,
  importExpenseFromEmail,
  webhookImportExpense,
  syncGmailExpenses,
} from "../controllers/expenseController.js";

const expenseRouter = express.Router();

expenseRouter
  .route("/gp")
  .get(authMiddleware, getExpenses)
  .post(authMiddleware, createExpense);

expenseRouter.route("/summary").get(authMiddleware, getSummary);
expenseRouter.route("/import-email").post(authMiddleware, importExpenseFromEmail);
expenseRouter.route("/webhook/email").post(webhookImportExpense);
expenseRouter.route("/sync-gmail").post(authMiddleware, syncGmailExpenses);

expenseRouter
  .route("/:id/gp")
  .get(authMiddleware, getExpenseById)
  .put(authMiddleware, updateExpense)
  .delete(authMiddleware, deleteExpense);

export default expenseRouter;

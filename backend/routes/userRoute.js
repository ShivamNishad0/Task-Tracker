import express from "express";
import User from "../models/userModel.js";

import {
  registerUser,
  loginUser,
  getCurrentUser,
  updateUserProfile,
  updatePassword,
 getUserProfile,
 googleAuth,
 googleAuthCallback,
 getWebhookToken,
 regenerateWebhookToken,
 gmailConnectUrl,
 gmailOAuthCallback,
 getGmailStatus,
 disconnectGmail,
 getMonthlyBudgets,
 setMonthlyBudget
} from "../controllers/userController.js";

import authMiddleware from "../middleware/auth.js";
import passport from 'passport';

const userRouter = express.Router();

// Public Routes
userRouter.post('/register', registerUser);
userRouter.post('/login', loginUser);
userRouter.get('/auth/google', googleAuth);
userRouter.get('/auth/google/callback', googleAuthCallback);

// Private Routes
userRouter.get('/me', authMiddleware, getCurrentUser);
userRouter.put('/profile', authMiddleware, updateUserProfile);
userRouter.put('/password', authMiddleware, updatePassword);
userRouter.put('/profile/:id', authMiddleware, getUserProfile);
userRouter.get('/webhook-token', authMiddleware, getWebhookToken);
userRouter.post('/webhook-token/regenerate', authMiddleware, regenerateWebhookToken);

// Gmail OAuth Sync Routes
userRouter.get('/gmail/connect', authMiddleware, gmailConnectUrl);
userRouter.get('/gmail/callback', gmailOAuthCallback);
userRouter.get('/gmail/status', authMiddleware, getGmailStatus);
userRouter.post('/gmail/disconnect', authMiddleware, disconnectGmail);

// Monthly Budget Routes
userRouter.get('/budgets', authMiddleware, getMonthlyBudgets);
userRouter.put('/budgets', authMiddleware, setMonthlyBudget);

export default userRouter;
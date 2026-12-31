// routes/authRoutes.ts
import { Router } from "express";
import {
  deleteAccount,
  forgotPassword,
  getMe,
  login,
  resetPassword,
  signup,
  updateAccount,
  verifyOtp,
} from "../controllers/authController.js";
import {
  googleLogin,
  googleSignup,
} from "../controllers/googleAuthController.js";
import { protect } from "../middleware/authMiddleware.js";
import {
  forgotPasswordLimiter,
  loginLimiter,
  otpLimiter,
  signupLimiter,
} from "../middleware/limiterMiddleware.js";
const router = Router();
router.post("/forgot-password", forgotPasswordLimiter, forgotPassword);
router.post("/verify-otp", otpLimiter, verifyOtp);
router.post("/reset-password", otpLimiter, resetPassword);

router.post("/signup", signupLimiter, signup);
router.post("/login", loginLimiter, login);
router.post("/google", loginLimiter, googleLogin);
router.post("/google/signup", signupLimiter, googleSignup);
router.get("/me", protect, getMe);
router.patch("/me", protect, updateAccount);
router.delete("/me", protect, deleteAccount);

export default router;

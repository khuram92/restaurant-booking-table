import type { Request } from "express";
import rateLimit from "express-rate-limit";

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10, 
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many login attempts. Please try again later." },
});

export const signupLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10, 
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many signup attempts. Please try again later." },
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 40, 
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many upload requests. Please try again later." },
});


// Count attempts per email, not per device
const emailKey = (req: Request) =>
  String(req.body?.email ?? "no-email").trim().toLowerCase();

export const forgotPasswordLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 5,
  keyGenerator: emailKey,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many code requests. Please try again in an hour." },
});

// Only failed attempts count, so a correct code is never blocked by itself
export const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  keyGenerator: emailKey,
  skipSuccessfulRequests: true,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many wrong codes. Please try again in 15 minutes." },
});


// Per customer, so nobody can use up the daily routes for everyone.
// Runs after protect, which sets userId
export const directionsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  keyGenerator: (req: Request) =>
    (req as Request & { userId?: string }).userId ?? "no-user",
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { message: "Too many direction requests. Please try again later." },
});
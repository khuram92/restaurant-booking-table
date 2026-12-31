import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import type { AuthRequest } from "../middleware/authMiddleware.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import { deleteUserCascade } from "../utils/cascade.js";
import { sendEmail } from "../utils/mailer.js";
import {
  EMAIL_REGEX,
  PAKISTANI_PHONE_REGEX,
  PASSWORD_MESSAGE,
  PASSWORD_REGEX,
  normalizePhone,
  parseDob,
} from "../utils/validation.js";
import { readGoogleToken } from "../utils/googleAccount.js";

const MAX_FOOD_INTERESTS = 20;

const createToken = (userId: string, role: string) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");

  return jwt.sign({ userId, role }, secret, { expiresIn: "7d" });
};

export const signup = async (req: Request, res: Response) => {
  try {
    const { firstName, lastName, email, dob, phone, address, password } =
      req.body;
    const requestedRole = req.body.role ?? "customer";

    if (!firstName || !lastName || !email || !dob || !phone || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    if (typeof email !== "string" || !EMAIL_REGEX.test(email.trim())) {
      return res
        .status(400)
        .json({ message: "Please enter a valid email address" });
    }

    const normalizedPhone = normalizePhone(phone);
    if (!PAKISTANI_PHONE_REGEX.test(normalizedPhone)) {
      return res.status(400).json({
        message: "Please enter a valid Pakistani phone number",
      });
    }

    if (typeof password !== "string" || !PASSWORD_REGEX.test(password)) {
      return res.status(400).json({ message: PASSWORD_MESSAGE });
    }

    if (!["customer", "restaurant", "admin"].includes(requestedRole)) {
      return res.status(400).json({ message: "Invalid account role" });
    }

    const parsedDob = parseDob(dob);
    if (!parsedDob) {
      return res.status(400).json({
        message:
          "Date of birth must be a valid date in YYYY-MM-DD or DD-MM-YYYY format",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: normalizedPhone }],
    });

    if (existingUser?.email === normalizedEmail) {
      return res.status(409).json({ message: "Email already registered" });
    }
    if (existingUser && String(existingUser.phone) === normalizedPhone) {
      return res
        .status(409)
        .json({ message: "Phone number already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: normalizedEmail,
      dob: parsedDob,
      phone: normalizedPhone,
      role: requestedRole,
      address: address,
      password: hashedPassword,
    });

    const { password: _password, ...safeUser } = user.toObject();

    return res.status(201).json({
      message: "Account created successfully",
      user: safeUser,
    });
  } catch (error: any) {
    console.error("Signup error:", error);

    if (error?.code === 11000) {
      return res.status(409).json({
        message: "Email or phone number already registered",
      });
    }

    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const token = createToken(user._id.toString(), user.role);
    const { password: _password, ...safeUser } = user.toObject();
    const restaurantExists = await Restaurant.findOne({ owner: user._id });
    return res.status(200).json({
      message: "Login successful",
      token,
      user: safeUser,
      hasRestaurant: !!restaurantExists,
    });
  } catch (error) {
    console.error("Login error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const getMe = async (req: AuthRequest, res: Response) => {
  try {
    if (!req.userId) {
      return res.status(401).json({ message: "Not authorized" });
    }

    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const {
      password,
      resetOtp: _otp,
      resetOtpExpiresAt: _otpExpiry,
      ...safeUser
    } = user.toObject();
    // The app hides the password boxes for accounts made with Google
    return res
      .status(200)
      .json({ user: { ...safeUser, hasPassword: !!password } });
  } catch (error) {
    console.error("Get profile error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const updateAccount = async (req: AuthRequest, res: Response) => {
  try {
    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const {
      firstName,
      lastName,
      phone,
      address,
      dob,
      foodInterests,
      currentPassword,
      newPassword,
      avatar,
    } = req.body;

    if (foodInterests !== undefined) {
      if (
        !Array.isArray(foodInterests) ||
        foodInterests.length > MAX_FOOD_INTERESTS
      ) {
        return res.status(400).json({
          message: `Choose up to ${MAX_FOOD_INTERESTS} food interests`,
        });
      }

      const cleaned: string[] = [];
      for (const item of foodInterests) {
        const name = typeof item === "string" ? item.trim() : "";
        if (!name || name.length > 40) {
          return res.status(400).json({ message: "Invalid food interest" });
        }
        if (!cleaned.some((c) => c.toLowerCase() === name.toLowerCase())) {
          cleaned.push(name);
        }
      }

      user.foodInterests = cleaned;
    }

    // Simple profile fields
    if (firstName !== undefined) {
      if (typeof firstName !== "string" || !firstName.trim()) {
        return res.status(400).json({ message: "First name cannot be empty" });
      }
      user.firstName = firstName.trim();
    }

    if (lastName !== undefined) {
      if (typeof lastName !== "string" || !lastName.trim()) {
        return res.status(400).json({ message: "Last name cannot be empty" });
      }
      user.lastName = lastName.trim();
    }

    if (phone !== undefined) {
      const normalizedPhone = normalizePhone(phone);
      // An unchanged old number is allowed, so older accounts can still save
      if (
        normalizedPhone !== user.phone &&
        !PAKISTANI_PHONE_REGEX.test(normalizedPhone)
      ) {
        return res.status(400).json({
          message: "Please enter a valid Pakistani phone number",
        });
      }
      user.phone = normalizedPhone;
    }

    if (address !== undefined) {
      user.address = String(address).trim();
    }

    if (dob !== undefined) {
      const date = new Date(dob);
      if (Number.isNaN(date.getTime()) || date > new Date()) {
        return res.status(400).json({ message: "Invalid date of birth" });
      }
      user.dob = date;
    }
          const changingPassword = newPassword !== undefined;

    if (changingPassword) {
      if (!user.password) {
        return res.status(400).json({
          message:
            "Your account uses Google. To add a password, log out and use Forgot Password.",
        });
      }
      if (!currentPassword || !(await user.comparePassword(currentPassword))) {
        return res
          .status(401)
          .json({ message: "Current password is incorrect" });
      }
    }

    if (changingPassword) {
      if (
        typeof newPassword !== "string" ||
        !PASSWORD_REGEX.test(newPassword)
      ) {
        return res.status(400).json({ message: PASSWORD_MESSAGE });
      }
      user.password = await bcrypt.hash(newPassword, 10);
    }
    if (avatar !== undefined) {
      const prefix = `https://res.cloudinary.com/${process.env.CLOUDINARY_CLOUD_NAME}/`;

      if (avatar === "") {
        user.set("avatar", undefined);
      } else if (typeof avatar !== "string" || !avatar.startsWith(prefix)) {
        return res.status(400).json({ message: "Invalid profile image" });
      } else {
        user.avatar = avatar;
      }
    }

    await user.save();

    const { password: _password, ...safeUser } = user.toObject();
    return res.status(200).json({ message: "Account updated", user: safeUser });
  } catch (error: any) {
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern ?? {})[0] ?? "field";
      return res
        .status(409)
        .json({ message: `That ${field} is already in use` });
    }
    console.error("Update account error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const deleteAccount = async (req: AuthRequest, res: Response) => {
  try {
        const { password, idToken } = req.body ?? {};

    const user = await User.findById(req.userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.password) {
      if (!password || typeof password !== "string") {
        return res
          .status(400)
          .json({ message: "Password is required to delete your account" });
      }
      if (!(await user.comparePassword(password))) {
        return res.status(401).json({ message: "Incorrect password" });
      }
    } else {
      // No password: log in with the same Google account again instead
      const google = await readGoogleToken(idToken);
      if (!google || google.googleId !== user.googleId) {
        return res
          .status(401)
          .json({ message: "Please confirm with your Google account" });
      }
    }

    const owned = await Restaurant.countDocuments({ owner: user._id });
    if (owned > 0) {
      return res.status(400).json({
        message: "Remove your restaurants before deleting your account",
      });
    }
    await deleteUserCascade(user._id);
    await user.deleteOne();

    return res.status(200).json({ message: "Account deleted" });
  } catch (error) {
    console.error("Delete account error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const forgotPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email } = req.body;

    if (!email) {
      res.status(400).json({ message: "Please provide an email address." });
      return;
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      res
        .status(404)
        .json({ message: "No account found with this email address." });
      return;
    }

    // Generate random 6-digit OTP (100000 - 999999)
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Hash the OTP before saving to DB for security
    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    // Expiry set for 10 minutes from now
    user.resetOtp = hashedOtp;
    user.resetOtpExpiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    // Use your existing sendEmail helper
    const emailSent = await sendEmail({
      to: user.email,
      subject: "Password Reset OTP Code",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2>Password Reset Request</h2>
          <p>Your 6-digit Verification Code is:</p>
          <h1 style="font-size: 36px; letter-spacing: 5px; color: #2563EB;">${otp}</h1>
          <p>This code will expire in <strong>10 minutes</strong>.</p>
          <p>If you did not request this, please ignore this email.</p>
        </div>
      `,
      text: `Your password reset code is: ${otp}. It expires in 10 minutes.`,
    });

    if (!emailSent) {
      res
        .status(500)
        .json({ message: "Failed to send OTP email. Please try again later." });
      return;
    }

    res.status(200).json({ message: "OTP sent successfully to your email." });
  } catch (error: any) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({
      message: error.message || "Failed to process forgot password request.",
    });
  }
};

export const verifyOtp = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, otp } = req.body;

    if (!email || !otp) {
      res.status(400).json({ message: "Email and OTP are required." });
      return;
    }

    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    const user = await User.findOne({
      email: email.toLowerCase(),
      resetOtp: hashedOtp,
      resetOtpExpiresAt: { $gt: new Date() }, // Ensure OTP has not expired
    });

    if (!user) {
      res.status(400).json({ message: "Invalid or expired OTP code." });
      return;
    }

    res.status(200).json({ message: "OTP verified successfully." });
  } catch (error: any) {
    res
      .status(500)
      .json({ message: error.message || "OTP verification failed." });
  }
};

// 3. Reset Password
export const resetPassword = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
      res
        .status(400)
        .json({ message: "Email, OTP, and new password are required." });
      return;
    }

    if (typeof newPassword !== "string" || !PASSWORD_REGEX.test(newPassword)) {
      res.status(400).json({ message: PASSWORD_MESSAGE });
      return;
    }

    const hashedOtp = crypto.createHash("sha256").update(otp).digest("hex");

    const user = await User.findOne({
      email: email.toLowerCase(),
      resetOtp: hashedOtp,
      resetOtpExpiresAt: { $gt: new Date() },
    });

    if (!user) {
      res.status(400).json({
        message: "Invalid or expired session. Please request a new OTP.",
      });
      return;
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(newPassword, salt);

    // Clear reset fields
    user.resetOtp = undefined;
    user.resetOtpExpiresAt = undefined;
    await user.save();

    res
      .status(200)
      .json({ message: "Password reset successful! You can now log in." });
  } catch (error: any) {
    res
      .status(500)
      .json({ message: error.message || "Failed to reset password." });
  }
};

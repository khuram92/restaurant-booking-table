import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import Restaurant from "../models/Restaurant.js";
import User, { type IUser } from "../models/User.js";
import { readGoogleToken } from "../utils/googleAccount.js";
import {
  PAKISTANI_PHONE_REGEX,
  normalizePhone,
  parseDob,
} from "../utils/validation.js";

const GOOGLE_FAILED = "Google login didn't work. Please try again.";

// The same answer as a normal login
const logIn = async (user: IUser) => {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not configured");

  const {
    password: _password,
    resetOtp: _otp,
    resetOtpExpiresAt: _otpExpiry,
    ...safeUser
  } = user.toObject();

  return {
    status: "loggedIn",
    token: jwt.sign({ userId: String(user._id), role: user.role }, secret, {
      expiresIn: "7d",
    }),
    user: safeUser,
    hasRestaurant: !!(await Restaurant.exists({ owner: user._id })),
  };
};

/**
 * Answers with one of:
 * loggedIn      - the account is connected to this Google account
 * needsPassword - the email has an account that isn't connected yet
 * needsDetails  - new person: the app asks for phone, date of birth and role
 */
// export const googleLogin = async (req: Request, res: Response) => {
//   try {
//     const { idToken, password } = req.body ?? {};
//     const google = await readGoogleToken(idToken);
//     if (!google) return res.status(401).json({ message: GOOGLE_FAILED });

//     const connected = await User.findOne({ googleId: google.googleId });
//     if (connected) return res.status(200).json(await logIn(connected));

//     const existing = await User.findOne({ email: google.email });
//     if (!existing) {
//       return res.status(200).json({
//         status: "needsDetails",
//         email: google.email,
//         firstName: google.firstName,
//         lastName: google.lastName,
//       });
//     }

//     if (existing.googleId) {
//       return res.status(409).json({
//         message: "This email is connected to another Google account.",
//       });
//     }

//     // Signup doesn't check that an email is real, so the owner proves it once
//     if (password === undefined) {
//       return res
//         .status(200)
//         .json({ status: "needsPassword", email: google.email });
//     }
//     if (
//       typeof password !== "string" ||
//       !(await existing.comparePassword(password))
//     ) {
//       return res.status(401).json({ message: "Incorrect password" });
//     }

//     existing.googleId = google.googleId;
//     await existing.save();
//     return res.status(200).json(await logIn(existing));
//   } catch (error) {
//     console.error("Google login error:", error);
//     return res.status(500).json({ message: "Something went wrong" });
//   }
// };

// // A new account, without a password
// export const googleSignup = async (req: Request, res: Response) => {
//   try {
//     const { idToken, phone, dob, role = "customer" } = req.body ?? {};
//     const google = await readGoogleToken(idToken);
//     if (!google) return res.status(401).json({ message: GOOGLE_FAILED });

//     // Some Google accounts have only one name, so the app may send them
//     const name = (value: unknown, fallback: string) =>
//       (typeof value === "string" && value.trim().slice(0, 50)) || fallback;
//     const firstName = name(req.body.firstName, google.firstName);
//     const lastName = name(req.body.lastName, google.lastName);
//     if (!firstName || !lastName) {
//       return res
//         .status(400)
//         .json({ message: "First and last name are required" });
//     }

//     const normalizedPhone = normalizePhone(phone);
//     if (!PAKISTANI_PHONE_REGEX.test(normalizedPhone)) {
//       return res
//         .status(400)
//         .json({ message: "Please enter a valid Pakistani phone number" });
//     }

//     const parsedDob = parseDob(dob);
//     if (!parsedDob) {
//       return res
//         .status(400)
//         .json({ message: "Please enter a valid date of birth" });
//     }

//     if (!["customer", "restaurant", "admin"].includes(role)) {
//       return res.status(400).json({ message: "Invalid account role" });
//     }

//     if (await User.exists({ email: google.email })) {
//       return res.status(409).json({ message: "Email already registered" });
//     }
//     if (await User.exists({ phone: normalizedPhone })) {
//       return res
//         .status(409)
//         .json({ message: "Phone number already registered" });
//     }

//     const user = await User.create({
//       firstName,
//       lastName,
//       email: google.email,
//       googleId: google.googleId,
//       phone: normalizedPhone,
//       dob: parsedDob,
//       role,
//     });
//     return res.status(201).json(await logIn(user));
//   } catch (error: any) {
//     if (error?.code === 11000) {
//       return res
//         .status(409)
//         .json({ message: "Email or phone number already registered" });
//     }
//     console.error("Google signup error:", error);
//     return res.status(500).json({ message: "Something went wrong" });
//   }
// };
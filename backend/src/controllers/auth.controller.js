import User, { accountUser } from "../models/User.js";
import Session from "../models/Session.js";
import bcrypt from "bcryptjs";
import { cookieOptions, generateToken, verifyToken } from "../lib/utils.js";
import { sendWelcomeEmail } from "../emails/emailHandlers.js";
import { decodeImage, imageError, uploadImage } from "../lib/imageUpload.js";
import { io, sessionRoom } from "../lib/socket.js";

const normalizeEmail = (email) => typeof email === "string" ? email.trim().toLowerCase() : "";
const validBcryptInput = (password) =>
  typeof password === "string" && password.length > 0 && Buffer.byteLength(password, "utf8") <= 72;

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body ?? {};
  const name = typeof fullName === "string" ? fullName.trim() : "";
  const normalizedEmail = normalizeEmail(email);

  if (!name || name.length > 100) {
    return res.status(400).json({ message: "Full name must be 1 to 100 characters" });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail) || normalizedEmail.length > 254) {
    return res.status(400).json({ message: "Invalid email format" });
  }
  if (!validBcryptInput(password) || password.length < 12) {
    return res.status(400).json({ message: "Use at least 12 characters and at most 72 UTF-8 bytes for your password" });
  }

  try {
    const savedUser = await User.create({
      email: normalizedEmail,
      fullName: name,
      password: await bcrypt.hash(password, 10),
    });
    await generateToken(savedUser._id, res);
    res.status(201).json(accountUser(savedUser));

    sendWelcomeEmail(savedUser.email, savedUser.fullName, process.env.CLIENT_URL)
      .catch((error) => console.error("Failed to send welcome email:", error.message));
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: "Email already exists" });
    console.error("Error in signup controller:", error.name);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const login = async (req, res) => {
  const { email, password } = req.body ?? {};
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || normalizedEmail.length > 254 || typeof password !== "string" || !password) {
    return res.status(400).json({ message: "Email and password are required" });
  }

  try {
    const user = await User.findOne({ email: normalizedEmail }).select("+password");
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    await generateToken(user._id, res);
    return res.status(200).json(accountUser(user));
  } catch (error) {
    console.error("Error in login controller:", error.name);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const logout = async (req, res) => {
  try {
    const claims = verifyToken(req.cookies.jwt);
    if (claims) {
      await Session.deleteOne({ _id: claims.jti, userId: claims.userId });
      io.in(sessionRoom(claims.jti)).disconnectSockets(true);
    }
    res.clearCookie("jwt", cookieOptions);
    return res.status(200).json({ message: "Logged out" });
  } catch (error) {
    console.error("Error in logout controller:", error.name);
    return res.status(503).json({ message: "Unable to log out. Please try again." });
  }
};

export const updateProfile = async (req, res) => {
  const bytes = decodeImage(req.body?.profilePic);
  if (!bytes) return res.status(400).json({ message: imageError });

  try {
    const userId = req.user._id;
    const upload = await uploadImage(bytes, {
      folder: `vynce/users/${userId}`,
      public_id: "avatar",
      overwrite: true,
    });

    const user = await User.findByIdAndUpdate(userId, { profilePic: upload.secure_url }, { new: true });
    if (!user) return res.status(404).json({ message: "User not found" });
    return res.status(200).json(accountUser(user));
  } catch (error) {
    console.error("Error in updateProfile:", error.name ?? error.http_code);
    return res.status(502).json({ message: "Unable to update the avatar" });
  }
};

import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { generateToken } from "../lib/utils.js";

export const signup = async (req, res) => {
  const { fullName, email, password } = req.body;

  try {
    if (!fullName || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const normalizeEmail =
      typeof email === "string" ? email.trim().toLocaleLowerCase() : "";
      
    const trimmedFullName = typeof fullName === "string" ? fullName.trim() : "";

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters" });
    }

    // Check email valid format
    const emailRegex = /^[\w\-\.]+@([\w-]+\.)+[\w-]{2,}$/gm;
    if (!emailRegex.test(normalizeEmail)) {
      return res.status(400).json({ message: "Invalid email format" });
    }

    const user = await User.findOne({ email: normalizeEmail });
    if (user) {
      return res.status(400).json({ message: "Email already exists" });
    }

    // Hash user password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new User({
      email: normalizeEmail,
      fullName: trimmedFullName,
      password: hashedPassword,
    });

    if (newUser) {
      const savedUser = await newUser.save();

      generateToken(savedUser._id, res);

      return res.status(201).json({
        _id: savedUser._id,
        fullName: savedUser.fullName,
        email: savedUser.email,
        profilePic: savedUser.profilePic,
      });
    } else {
      return res.status(400).json({ message: "Invalid user" });
    }
  } catch (error) {
    console.error("Error in signup controller: ", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const login = async (req, res) => {
  res.send("login endpoint");
};

export const logout = async (req, res) => {
  res.send("logout endpoint");
};

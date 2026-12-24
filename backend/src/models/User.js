import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  fullName: { type: String, required: true, trim: true, maxlength: 100 },
  password: { type: String, required: true, select: false },
  profilePic: { type: String, default: "" },
}, { timestamps: true });

export function publicUser(user) {
  const { _id, fullName, profilePic } = user;
  return { _id, fullName, profilePic };
}

export function accountUser(user) {
  return { ...publicUser(user), email: user.email, createdAt: user.createdAt };
}

export default mongoose.model("User", userSchema);

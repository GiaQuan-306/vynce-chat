import User from "../models/User.js";
import { activeSession, verifyToken } from "../lib/utils.js";

export const protectRoute = async (req, res, next) => {
  try {
    const claims = verifyToken(req.cookies.jwt);
    if (!claims || !(await activeSession(claims))) {
      return res.status(401).json({ message: "Session expired or invalid" });
    }

    const user = await User.findById(claims.userId);
    if (!user) return res.status(401).json({ message: "Session expired or invalid" });

    req.user = user;
    return next();
  } catch (error) {
    console.error("Error in protectRoute middleware:", error);
    return res.status(500).json({ message: "Internal server error" });
  }
};

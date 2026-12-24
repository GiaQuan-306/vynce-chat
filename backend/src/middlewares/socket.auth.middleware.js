import User from "../models/User.js";
import { activeSession, verifyToken } from "../lib/utils.js";

export const socketAuthMiddleware = async (socket, next) => {
  try {
    const cookie = socket.handshake.headers.cookie?.split(";")
      .map((part) => part.trim()).find((part) => part.startsWith("jwt="));
    const claims = verifyToken(cookie?.slice(4));
    if (!claims || !(await activeSession(claims)) || !(await User.exists({ _id: claims.userId }))) {
      return next(new Error("Unauthorized"));
    }

    socket.data.userId = claims.userId;
    socket.data.session = claims;
    return next();
  } catch (error) {
    console.error("Socket authentication error:", error);
    return next(new Error("Connection unavailable"));
  }
};

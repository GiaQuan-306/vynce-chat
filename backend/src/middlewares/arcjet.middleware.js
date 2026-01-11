import aj from "../lib/arcjet.js";
import { isSpoofedBot } from "@arcjet/inspect";

export const arcjetProtection = async (req, res, next) => {
  try {
    const decision = await aj.protect(req);

    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        return res.status(429).json({ message: "Too Many Request" });
      } else if (decision.reason.isBot()) {
        return res.status(403).json({ message: "No Bot Allowed" });
      } else {
        return res.status(403).json({ message: "Forbidden" });
      }
    }

    if (decision.results.some(isSpoofedBot)) {
      return res.status(403).json({
        error: "Spoofed Bot detected",
        message: "Malicious Bot activity detected",
      });
    }

    return next();
  } catch (error) {
    console.error("Arcjet Protection error: ", error);
    return next();
  }
};

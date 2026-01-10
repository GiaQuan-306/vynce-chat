import aj from "../lib/arcjet.js";
import { isSpoofedBot } from "@arcjet/inspect";

export const arcjetProtection = async (req, res, next) => {
  try {
    const decision = await aj.protect(req);

    if (decision.isDenied()) {
      if (decision.reason.isRateLimit()) {
        res.status(429).json({ message: "Too Many Request" });
      } else if (decision.reason.isBot()) {
        res.status(403).json({ message: "No Bot Allowed" });
      } else {
        res.status(403).json({ message: "Forbidden" });
      }
    }

    if (decision.results.some(isSpoofedBot)) {
      res.status(403).json({
        error: "Spoofed Bot detected",
        message: "Malicious Bot activity detected",
      });
    }

    next();
  } catch (error) {
    console.error("Arcjet Protection error: ", error);
    next();
  }
};

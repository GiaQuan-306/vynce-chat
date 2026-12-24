import { randomUUID } from "node:crypto";
import jwt from "jsonwebtoken";
import Session from "../models/Session.js";

export const cookieOptions = {
  httpOnly: true,
  sameSite: "strict",
  secure: process.env.NODE_ENV !== "development",
};

const sessionSeconds = 7 * 24 * 60 * 60;

export function verifyToken(token) {
  try {
    const claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof claims?.jti === "string" && typeof claims?.userId === "string" && Number.isFinite(claims.exp)) {
      return claims;
    }
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) throw error;
  }
  return null;
}

export function activeSession({ jti, userId }) {
  return Session.exists({ _id: jti, userId, expiresAt: { $gt: new Date() } });
}

export async function generateToken(userId, res) {
  const jti = randomUUID();
  const token = jwt.sign({ userId: String(userId) }, process.env.JWT_SECRET, {
    expiresIn: sessionSeconds,
    jwtid: jti,
  });

  await Session.create({ _id: jti, userId, expiresAt: new Date(jwt.decode(token).exp * 1000) });
  res.cookie("jwt", token, { ...cookieOptions, maxAge: sessionSeconds * 1000 });
}

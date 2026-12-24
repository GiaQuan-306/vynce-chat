import express from "express";
import "dotenv/config";
import path from "path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth.route.js";
import messageRoutes from "./routes/message.route.js";
import { connectDB } from "./lib/db.js";
import { app, server } from "./lib/socket.js";
import Message from "./models/Message.js";
import Session from "./models/Session.js";

const PORT = process.env.PORT || 3000;
if (!process.env.JWT_SECRET) throw new Error("JWT_SECRET is not configured");

const frontendDist = fileURLToPath(new URL("../../frontend/dist/", import.meta.url));

app.use(express.json({ limit: "7mb" }));
app.use(express.urlencoded({ extended: false, limit: "16kb" }));

app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(cookieParser());
app.use("/api", (_req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  next();
});

app.use("/api/auth", authRoutes);
app.use("/api/message", messageRoutes);
app.use("/api", (_req, res) => res.status(404).json({ message: "API route not found" }));

// Make ready for deployment
if (process.env.NODE_ENV === "production") {
  app.use(express.static(frontendDist));

  app.get("*", (req, res) => {
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}

await connectDB();
await Promise.all([Message.init(), Session.init()]);

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}: http://localhost:${PORT}`);
});

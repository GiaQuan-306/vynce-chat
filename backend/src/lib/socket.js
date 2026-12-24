import { Server } from "socket.io";
import http from "node:http";
import express from "express";
import "dotenv/config";
import { socketAuthMiddleware } from "../middlewares/socket.auth.middleware.js";
import { activeSession } from "./utils.js";

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL, credentials: true },
  allowRequest(req, done) {
    const { origin, host, "sec-fetch-site": fetchSite } = req.headers;
    const sameOrigin = fetchSite === "same-origin" && ["http:", "https:"].some(
      (protocol) => origin === `${protocol}//${host}`,
    );
    done(null, origin ? origin === process.env.CLIENT_URL || sameOrigin : !fetchSite || fetchSite === "same-origin");
  },
});

io.use(socketAuthMiddleware);

export const userRoom = (userId) => `user:${userId}`;
export const sessionRoom = (sessionId) => `session:${sessionId}`;

function broadcastPresence() {
  const users = [...io.sockets.adapter.rooms.keys()]
    .filter((room) => room.startsWith("user:"))
    .map((room) => room.slice(5));
  io.emit("getOnlineUsers", users);
}

io.on("connection", async (socket) => {
  const { userId, session } = socket.data;
  const timer = setTimeout(() => socket.disconnect(true), Math.max(0, session.exp * 1000 - Date.now()));
  socket.on("disconnect", () => {
    clearTimeout(timer);
    broadcastPresence();
  });

  try {
    await socket.join(sessionRoom(session.jti));
    if (!(await activeSession(session)) || Date.now() >= session.exp * 1000) {
      return socket.disconnect(true);
    }
    if (!socket.connected) return;

    await socket.join(userRoom(userId));
    broadcastPresence();
    socket.emit("sessionReady");
  } catch (error) {
    console.error("Unable to initialize socket session:", error);
    socket.disconnect(true);
  }
});

export { app, server, io };

// Keep the existing message controller working until it switches to user rooms.
export function getReceiverSocketId(userId) {
  return io.sockets.adapter.rooms.get(userRoom(userId))?.values().next().value;
}

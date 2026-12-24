import mongoose from "mongoose";
import User, { publicUser } from "../models/User.js";
import Message from "../models/Message.js";
import cloudinary from "../lib/cloudinary.js";
import { decodeImage, imageError, uploadImage } from "../lib/imageUpload.js";
import { io, userRoom } from "../lib/socket.js";

const pageSize = 50;

function toMessage(message) {
  const { _id, senderId, receiverId, text, image, imagePublicId, createdAt } = message;
  return {
    _id, senderId, receiverId, text, createdAt,
    image: imagePublicId ? `/api/message/media/${_id}` : image,
  };
}

const publicFields = "_id fullName profilePic";

export const getAllContacts = async (req, res) => {
  try {
    const { cursor } = req.query;
    if (cursor !== undefined && !mongoose.isObjectIdOrHexString(cursor)) {
      return res.status(400).json({ message: "Invalid contact cursor" });
    }
    const idFilter = { $ne: req.user._id, ...(cursor ? { $gt: cursor } : {}) };
    const users = await User.find({ _id: idFilter }, publicFields).sort({ _id: 1 }).limit(pageSize + 1).lean();
    const items = users.slice(0, pageSize);
    return res.json({ items, nextCursor: users.length > pageSize ? items.at(-1)._id : null });
  } catch (error) {
    console.error("Error getting contacts:", error.name);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getMessageImage = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: "Invalid message id" });

  try {
    const userId = req.user._id;
    const message = await Message.findOne({
      _id: id,
      $or: [{ senderId: userId }, { receiverId: userId }],
    }).select("imagePublicId imageFormat").lean();
    if (!message?.imagePublicId) return res.status(404).json({ message: "Image not found" });

    const url = cloudinary.utils.private_download_url(message.imagePublicId, message.imageFormat, {
      type: "authenticated",
      resource_type: "image",
      expires_at: Math.floor(Date.now() / 1000) + 300,
    });
    res.set("Cache-Control", "private, no-store");
    return res.redirect(url);
  } catch (error) {
    console.error("Error getting message image:", error.name);
    return res.status(500).json({ message: "Unable to load image" });
  }
};

export const getChatPartners = async (req, res) => {
  try {
    const userId = req.user._id;
    const [outgoing, incoming] = await Promise.all([
      Message.distinct("receiverId", { senderId: userId }),
      Message.distinct("senderId", { receiverId: userId }),
    ]);

    const partnerIds = [...new Set([...outgoing, ...incoming].filter(mongoose.isObjectIdOrHexString).map(String))];
    const users = await User.find({ _id: { $in: partnerIds } }, publicFields).lean();
    return res.json(users);
  } catch (error) {
    console.error("Error getting chat partners:", error.name);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const getMessageByUserId = async (req, res) => {
  const { id } = req.params;
  const { before, after } = req.query;
  if (!mongoose.isObjectIdOrHexString(id) || (before !== undefined && after !== undefined) ||
      [before, after].some((cursor) => cursor !== undefined && !mongoose.isObjectIdOrHexString(cursor))) {
    return res.status(400).json({ message: "Invalid conversation or cursor" });
  }

  try {
    const userId = req.user._id;
    const messages = await Message.find({
      $or: [{ senderId: userId, receiverId: id }, { senderId: id, receiverId: userId }],
      ...(before ? { _id: { $lt: before } } : {}),
      ...(after ? { _id: { $gt: after } } : {}),
    }).sort({ _id: after ? 1 : -1 }).limit(pageSize + 1).lean();

    const page = messages.slice(0, pageSize);
    const nextCursor = messages.length > pageSize ? page.at(-1)._id : null;
    return res.json({ items: (after ? page : page.reverse()).map(toMessage), nextCursor });
  } catch (error) {
    console.error("Error getting message history:", error.name);
    return res.status(500).json({ message: "Internal server error" });
  }
};

export const sendMessage = async (req, res) => {
  const senderId = req.user._id;
  const { id: receiverId } = req.params;
  const { text, image, clientMessageId } = req.body ?? {};
  if (!mongoose.isObjectIdOrHexString(receiverId) || senderId.equals(receiverId)) {
    return res.status(400).json({ message: "Invalid recipient" });
  }
  if (text != null && (typeof text !== "string" || text.trim().length > 2000)) {
    return res.status(400).json({ message: "Message must be at most 2000 characters" });
  }
  if (clientMessageId !== undefined && (typeof clientMessageId !== "string" ||
      !/^[a-f\d-]{36}$/i.test(clientMessageId))) {
    return res.status(400).json({ message: "Invalid message identifier" });
  }
  const content = text?.trim();
  const bytes = image == null ? null : decodeImage(image);
  if (image != null && !bytes) return res.status(400).json({ message: imageError });
  if (!content && !bytes) return res.status(400).json({ message: "Text or image is required" });

  function resend(saved) {
    if (!saved.receiverId.equals(receiverId)) {
      return res.status(409).json({ message: "This message belongs to another conversation" });
    }
    return res.status(200).json(toMessage(saved));
  }

  try {
    if (clientMessageId) {
      const existing = await Message.findOne({ senderId, clientMessageId });
      if (existing) return resend(existing);
    }
    const receiver = await User.findById(receiverId, publicFields).lean();
    if (!receiver) return res.status(404).json({ message: "Receiver not found" });

    const upload = bytes && await uploadImage(bytes, {
      folder: "vynce/chat/images",
      type: "authenticated",
      ...(clientMessageId ? { public_id: `${senderId}-${clientMessageId}`, overwrite: false } : {}),
    });
    const saved = await Message.create({
      senderId, receiverId, text: content, clientMessageId,
      imagePublicId: upload?.public_id, imageFormat: upload?.format,
    });

    const message = toMessage(saved);
    io.to(userRoom(receiverId.toLowerCase())).emit("newMessage", { message, partner: publicUser(req.user) });
    io.to(userRoom(senderId)).emit("newMessage", { message, partner: publicUser(receiver) });
    return res.status(201).json(message);
  } catch (error) {
    if (error.code === 11000 && clientMessageId) {
      const existing = await Message.findOne({ senderId, clientMessageId }).catch(() => null);
      if (existing) return resend(existing);
    }
    console.error("Error sending message:", error.name ?? error.http_code);
    return res.status(500).json({ message: "Unable to send message" });
  }
};

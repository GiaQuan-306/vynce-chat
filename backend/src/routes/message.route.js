import { Router } from "express";
import {
  sendMessage,
  getAllContacts,
  getChatPartners,
  getMessageByUserId,
  getMessageImage,
} from "../controllers/message.controller.js";
import { protectRoute } from "../middlewares/auth.middleware.js";
import { arcjetProtection } from "../middlewares/arcjet.middleware.js";

const router = Router();

router.use(arcjetProtection, protectRoute); // Use arcjetProtection, protectRoute on every endpoints

router.get("/contacts", getAllContacts);

router.get("/chats", getChatPartners);

router.get("/media/:id", getMessageImage);

router.get("/:id", getMessageByUserId);

router.post("/send/:id", sendMessage);

export default router;

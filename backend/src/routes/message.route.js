import { Router } from "express";
import { send } from "../controllers/message.controller.js";

const router = Router()

router.get("/send", send)

export default router;
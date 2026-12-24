import { Router } from "express";
import {
  login,
  logout,
  signup,
  updateProfile,
} from "../controllers/auth.controller.js";
import { protectRoute } from "../middlewares/auth.middleware.js";
import { arcjetProtection } from "../middlewares/arcjet.middleware.js";
import { accountUser } from "../models/User.js";

const router = Router();

router.post("/logout", logout);
router.use(arcjetProtection); // Use arcjetProtection on every api endpoint

router.post("/signup", signup);

router.post("/login", login);

router.put("/update-profile", protectRoute, updateProfile);

router.get("/check", protectRoute, (req, res) =>
  res.status(200).json(accountUser(req.user))
);

export default router;

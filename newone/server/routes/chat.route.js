import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { chat } from "../controllers/chat.controller.js";

const router = express.Router();

router.post("/", isAuth, chat);

export default router;

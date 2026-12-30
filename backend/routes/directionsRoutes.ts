import { Router } from "express";
import { getDirections } from "../controllers/directionsController.js";
import { protect } from "../middleware/authMiddleware.js";
import { directionsLimiter } from "../middleware/limiterMiddleware.js";

const router = Router();

router.post("/", protect, directionsLimiter, getDirections);

export default router;
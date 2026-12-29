import { Router } from "express";
import {
  createMenuItem,
  deleteMenuItem,
  getMenu,
  saveCategoryOrder,
  updateMenuItem,
} from "../controllers/menuController.js";
import {
  authorize,
  optionalAuth,
  protect,
} from "../middleware/authMiddleware.js";

const router = Router();

router.get("/restaurant/:restaurantId", optionalAuth, getMenu);

// Everything below is for restaurant owners (an admin can own a restaurant too)
router.use(protect, authorize("restaurant", "admin"));

router.post("/", createMenuItem);
router.put("/categories", saveCategoryOrder);
router.patch("/:id", updateMenuItem);
router.delete("/:id", deleteMenuItem);

export default router;
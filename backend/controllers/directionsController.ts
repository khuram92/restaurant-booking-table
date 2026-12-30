import type { Response } from "express";
import mongoose from "mongoose";
import type { AuthRequest } from "../middleware/authMiddleware.js";
import Restaurant from "../models/Restaurant.js";
import { getRoute, RouteError } from "../utils/routing.js";

// // The way from the customer to a restaurant
// export const getDirections = async (req: AuthRequest, res: Response) => {
//   try {
//     const { restaurantId, latitude, longitude, mode = "car" } = req.body ?? {};

//     if (!mongoose.isValidObjectId(restaurantId)) {
//       return res.status(400).json({ message: "Invalid restaurant id" });
//     }
//     if (
//       !Number.isFinite(latitude) ||
//       !Number.isFinite(longitude) ||
//       Math.abs(latitude) > 90 ||
//       Math.abs(longitude) > 180
//     ) {
//       return res.status(400).json({ message: "Invalid location" });
//     }
//     if (mode !== "car" && mode !== "walk") {
//       return res.status(400).json({ message: "Invalid travel mode" });
//     }

//     const restaurant = await Restaurant.findById(restaurantId).select(
//       "latitude longitude isActive",
//     );
//     if (!restaurant || restaurant.isActive === false) {
//       return res.status(404).json({ message: "Restaurant not found" });
//     }
//     if (
//       typeof restaurant.latitude !== "number" ||
//       typeof restaurant.longitude !== "number"
//     ) {
//       return res.status(404).json({
//         message: "This restaurant hasn't added its map location yet.",
//       });
//     }

//     const route = await getRoute(
//       { latitude, longitude },
//       { latitude: restaurant.latitude, longitude: restaurant.longitude },
//       mode,
//     );
//     return res.status(200).json({ route });
//   } catch (error) {
//     if (error instanceof RouteError) {
//       return res.status(404).json({ message: error.message });
//     }
//     console.error("Directions error:", error);
//     return res
//       .status(502)
//       .json({ message: "Directions aren't available right now." });
//   }
// };
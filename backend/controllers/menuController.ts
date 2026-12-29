import type { Response } from "express";
import mongoose from "mongoose";
import type { AuthRequest } from "../middleware/authMiddleware.js";
import MenuItem from "../models/MenuItem.js";
import Restaurant from "../models/Restaurant.js";
import {
  getParam,
  isCloudinaryAsset,
  RESTAURANT_IMAGE_FOLDER,
} from "../utils/validation.js";

const MAX_ITEMS = 200;

type MenuInput = { error: string } | { data: Record<string, unknown> };

/** Checks the fields that were sent. A new item needs a name, category and price. */
const readMenuInput = (
  body: Record<string, unknown>,
  isNew: boolean,
): MenuInput => {
  const data: Record<string, unknown> = {};

  for (const [key, label, max] of [
    ["name", "Name", 100],
    ["category", "Category", 50],
  ] as const) {
    const value = body[key];
    if (value === undefined && !isNew) continue;
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.trim().length > max
    ) {
      return { error: `${label} is required (up to ${max} characters)` };
    }
    data[key] = value.trim();
  }

  if (body.price !== undefined || isNew) {
    const price = body.price;
    if (
      typeof price !== "number" ||
      !Number.isInteger(price) ||
      price < 1 ||
      price > 1_000_000
    ) {
      return { error: "Price must be a whole number of rupees, at least 1" };
    }
    data.price = price;
  }

  if (body.description !== undefined) {
    const text = body.description;
    if (typeof text !== "string" || text.trim().length > 500) {
      return { error: "Description must be text of up to 500 characters" };
    }
    data.description = text.trim();
  }

  if (body.image !== undefined) {
    // An empty text removes the photo
    if (
      body.image !== "" &&
      !isCloudinaryAsset(body.image, RESTAURANT_IMAGE_FOLDER)
    ) {
      return { error: "The photo must be uploaded through the app" };
    }
    data.image = body.image;
  }

  if (body.isAvailable !== undefined) {
    if (typeof body.isAvailable !== "boolean") {
      return { error: "isAvailable must be true or false" };
    }
    data.isAvailable = body.isAvailable;
  }

  return { data };
};

const findMyRestaurant = (req: AuthRequest) =>
  Restaurant.findOne({ owner: req.userId }).select("_id");

// Public: customers see available items, the owner sees every item
export const getMenu = async (req: AuthRequest, res: Response) => {
  try {
    const restaurantId = getParam(req.params.restaurantId);
    if (!mongoose.isValidObjectId(restaurantId)) {
      return res.status(400).json({ message: "Invalid restaurant id" });
    }

    const restaurant = await Restaurant.findById(restaurantId).select(
      "owner isActive menuCategories",
    );
    const isOwner =
      !!req.userId && restaurant?.owner?.toString() === req.userId;
    if (!restaurant || (restaurant.isActive === false && !isOwner)) {
      return res.status(404).json({ message: "Restaurant not found" });
    }

    const items = await MenuItem.find({
      restaurant: restaurant._id,
      ...(isOwner ? {} : { isAvailable: true }),
    }).sort({ category: 1, name: 1 });

    // Put the categories in the owner's order. New ones go last, A to Z.
    const order = (restaurant.menuCategories ?? []).map((c) => c.toLowerCase());
    const position = (category: string) => {
      const index = order.indexOf(category.toLowerCase());
      return index === -1 ? order.length : index;
    };
    items.sort((a, b) => position(a.category) - position(b.category));

    return res.status(200).json({ items });
  } catch (error) {
    console.error("Get menu error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const createMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const input = readMenuInput(req.body ?? {}, true);
    if ("error" in input) {
      return res.status(400).json({ message: input.error });
    }

    const restaurant = await findMyRestaurant(req);
    if (!restaurant) {
      return res.status(404).json({ message: "Create your restaurant first" });
    }

    const count = await MenuItem.countDocuments({ restaurant: restaurant._id });
    if (count >= MAX_ITEMS) {
      return res
        .status(400)
        .json({ message: `A menu can have up to ${MAX_ITEMS} items` });
    }

    const item = await MenuItem.create({
      ...input.data,
      restaurant: restaurant._id,
    });
    return res.status(201).json({ message: "Item added", item });
  } catch (error) {
    console.error("Create menu item error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const updateMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const input = readMenuInput(req.body ?? {}, false);
    if ("error" in input) {
      return res.status(400).json({ message: input.error });
    }
    if (Object.keys(input.data).length === 0) {
      return res.status(400).json({ message: "Nothing to update" });
    }

    // Only finds the item if it's on the caller's own menu
    const restaurant = await findMyRestaurant(req);
    const item =
      restaurant &&
      (await MenuItem.findOne({ _id: id, restaurant: restaurant._id }));
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    item.set(input.data);
    await item.save();
    return res.status(200).json({ message: "Item updated", item });
  } catch (error) {
    console.error("Update menu item error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};

export const deleteMenuItem = async (req: AuthRequest, res: Response) => {
  try {
    const id = getParam(req.params.id);
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ message: "Invalid item id" });
    }

    const restaurant = await findMyRestaurant(req);
    const item =
      restaurant &&
      (await MenuItem.findOne({ _id: id, restaurant: restaurant._id }));
    if (!item) {
      return res.status(404).json({ message: "Item not found" });
    }

    await item.deleteOne();
    return res.status(200).json({ message: "Item deleted" });
  } catch (error) {
    console.error("Delete menu item error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
// The owner saves the order of the menu's categories
export const saveCategoryOrder = async (req: AuthRequest, res: Response) => {
  try {
    const categories = req.body?.categories;
    if (
      !Array.isArray(categories) ||
      categories.length > MAX_ITEMS ||
      !categories.every(
        (c) => typeof c === "string" && c.trim() && c.length <= 50,
      )
    ) {
      return res.status(400).json({ message: "Invalid category order" });
    }

    const result = await Restaurant.updateOne(
      { owner: req.userId },
      { $set: { menuCategories: categories.map((c: string) => c.trim()) } },
    );
    if (result.matchedCount === 0) {
      return res.status(404).json({ message: "Create your restaurant first" });
    }

    return res.status(200).json({ message: "Order saved" });
  } catch (error) {
    console.error("Save category order error:", error);
    return res.status(500).json({ message: "Something went wrong" });
  }
};
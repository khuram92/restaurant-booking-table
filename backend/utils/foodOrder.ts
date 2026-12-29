import mongoose from "mongoose";
import type { IOrderItem } from "../models/Booking.js";
import MenuItem from "../models/MenuItem.js";

const MAX_DISHES = 50; // different dishes in one order
const MAX_QUANTITY = 100; // of one dish

type FoodOrder =
  | { error: string }
  | { items: IOrderItem[]; foodTotal: number };

/**
 * Turns [{ menuItemId, quantity }] from the app into the order to save.
 * Names and prices always come from the database, never from the app.
 */
export const readFoodOrder = async (
  restaurantId: mongoose.Types.ObjectId,
  input: unknown,
): Promise<FoodOrder> => {
  if (input === undefined || input === null) return { items: [], foodTotal: 0 };
  if (!Array.isArray(input) || input.length > MAX_DISHES) {
    return { error: `Choose up to ${MAX_DISHES} different dishes` };
  }

  const quantities = new Map<string, number>();
  for (const line of input) {
    const quantity = line?.quantity;
    const id = mongoose.isValidObjectId(line?.menuItemId)
      ? String(new mongoose.Types.ObjectId(String(line.menuItemId)))
      : "";
    if (
      !id ||
      quantities.has(id) ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_QUANTITY
    ) {
      return { error: "Your food order isn't valid. Please choose again." };
    }
    quantities.set(id, quantity);
  }
  if (quantities.size === 0) return { items: [], foodTotal: 0 };

  const dishes = await MenuItem.find({
    _id: { $in: [...quantities.keys()] },
    restaurant: restaurantId,
    isAvailable: true,
  });
  if (dishes.length !== quantities.size) {
    return {
      error: "Some dishes are no longer available. Please check your order.",
    };
  }

  const items = dishes.map((dish) => ({
    menuItem: dish._id,
    name: dish.name,
    price: dish.price,
    quantity: quantities.get(String(dish._id))!,
    image: dish.image || undefined,
  }));
  return {
    items,
    foodTotal: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
  };
};
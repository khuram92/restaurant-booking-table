import type { MenuItem } from "../api/menuApi";

/** How many of each dish: { menuItemId: quantity } */
export type FoodQuantities = Record<string, number>;

/** Reads the order passed between screens. Anything unreadable counts as no food. */
export const parseFood = (value?: string): FoodQuantities => {
  try {
    const data = JSON.parse(value || "{}");
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
};

/** The chosen dishes with their current menu prices, and the total. */
export const getOrder = (menu: MenuItem[], quantities: FoodQuantities) => {
  const lines = menu
    .filter((item) => item.isAvailable && quantities[item._id] > 0)
    .map((item) => ({ item, quantity: quantities[item._id] }));

  return {
    lines,
    count: lines.reduce((sum, l) => sum + l.quantity, 0),
    total: lines.reduce((sum, l) => sum + l.item.price * l.quantity, 0),
  };
};

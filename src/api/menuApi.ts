import * as SecureStore from "expo-secure-store";

import { API_URL, fetchWithTimeout } from "./config";

export type MenuItem = {
  _id: string;
  name: string;
  description?: string;
  category: string;
  price: number; // whole rupees
  image?: string;
  isAvailable: boolean;
};

export type MenuItemInput = {
  name: string;
  description: string;
  category: string;
  price: number;
  image: string; // empty = no photo
};

const request = async <T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" = "GET",
  body?: object,
): Promise<T> => {
  const token = await SecureStore.getItemAsync("authToken");

  const response = await fetchWithTimeout(`${API_URL}/menu${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Something went wrong");
  return data as T;
};

// Customers get available items only. The owner gets every item.
export const getMenu = async (restaurantId: string): Promise<MenuItem[]> =>
  (await request<{ items: MenuItem[] }>(`/restaurant/${restaurantId}`)).items;

export const createMenuItem = async (input: MenuItemInput): Promise<MenuItem> =>
  (await request<{ item: MenuItem }>("/", "POST", input)).item;

export const updateMenuItem = async (
  id: string,
  changes: Partial<MenuItemInput & { isAvailable: boolean }>,
): Promise<MenuItem> =>
  (await request<{ item: MenuItem }>(`/${id}`, "PATCH", changes)).item;

export const deleteMenuItem = (id: string) =>
  request<{ message: string }>(`/${id}`, "DELETE");
// Saves the order the categories show in
export const saveCategoryOrder = (categories: string[]) =>
  request<{ message: string }>("/categories", "PUT", { categories });
export const formatPrice = (price: number) =>
  `Rs ${price.toLocaleString("en-US")}`;

/** Groups items by category, keeping the order the categories come in. */
export const groupByCategory = (items: MenuItem[]) => {
  const groups = new Map<string, { title: string; data: MenuItem[] }>();
  items.forEach((item) => {
    const key = item.category.toLowerCase();
    const group = groups.get(key);
    if (group) group.data.push(item);
    else groups.set(key, { title: item.category, data: [item] });
  });

  const result = [...groups.values()];
  result.forEach((g) => g.data.sort((a, b) => a.name.localeCompare(b.name)));
  return result;
};
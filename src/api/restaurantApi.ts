import axios from "axios";
import * as SecureStore from "expo-secure-store";

import { API_URL, REQUEST_TIMEOUT_MS } from "./config";

const API = axios.create({
  baseURL: API_URL,
  timeout: REQUEST_TIMEOUT_MS,
});

export type NewRestaurant = {
  name: string;
  cuisines: string;
  city: string;
  province?: string;
  address: string;
  phone: string;
  description?: string;
  images: string[];
  openingTime: string;
  closingTime: string;
  closedWeekdays?: number[]; // 0 = Sunday
  closedDates?: string[]; // "YYYY-MM-DD"
  discountPercent?: number; // off food, 0 = none
  discountWeekdays?: number[]; // 0 = Sunday, empty = every day
  discountUntil?: string; // "YYYY-MM-DD", empty = no end date
  floorNumbers: string[];
  availableSeats: number;
  seatingTypes: string[];
  latitude?: number;
  longitude?: number;
  reviewCount?: number;
  numReviews?: number;
  isFeatured?: boolean; // ignored by the server: only admins can feature a restaurant
};

export interface Restaurant {
  _id: string;
  name: string;
  cuisines: string;
  city: string;
  province: string;
  address: string;
  phone: string;
  description: string;
  images: string[];
  openingTime: string;
  closingTime: string;
  closedWeekdays?: number[]; // 0 = Sunday
  closedDates?: string[]; // "YYYY-MM-DD"
  discountPercent?: number; // off food, 0 = none
  discountWeekdays?: number[]; // 0 = Sunday, empty = every day
  discountUntil?: string; // "YYYY-MM-DD", empty = no end date
  rating: number;
  reviewCount: number;
  floorNumbers: string[];
  availableSeats: number;
  seatingTypes: string[];
  latitude?: number;
  longitude?: number;
  isFeatured?: boolean;
  isActive?: boolean;
}

export type FeaturedRestaurant = Restaurant;

export const createRestaurant = async (
  data: NewRestaurant,
): Promise<Restaurant> => {
  const token = await SecureStore.getItemAsync("authToken");
  if (!token) throw new Error("You must be logged in");

  try {
    const response = await API.post("/restaurants", data, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.restaurant;
  } catch (error: any) {
    throw new Error(
      error?.response?.data?.message || "Could not create restaurant",
    );
  }
};

export const getMyRestaurant = async (): Promise<Restaurant | null> => {
  const token = await SecureStore.getItemAsync("authToken");
  if (!token) throw new Error("You must be logged in");

  try {
    const response = await API.get("/restaurants/mine", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.restaurant;
  } catch (error: any) {
    const status = error?.response?.status;
    const message = error?.response?.data?.message;

    if (
      status === 404 &&
      typeof message === "string" &&
      /no restaurant/i.test(message)
    ) {
      return null;
    }

    throw new Error(message || "Could not load your restaurant");
  }
};

export const getRestaurantById = async (
  restaurantId: string,
): Promise<Restaurant> => {
  const response = await API.get(`/restaurants/${restaurantId}`);
  return response.data.restaurant;
};

export type RestaurantQuery = {
  city?: string;
  search?: string;
  page?: number;
  limit?: number;
};

export type RestaurantPage = {
  restaurants: Restaurant[];
  total: number;
  page: number;
  pages: number;
};

// One page of results. Use page / pages to load more (e.g. infinite scroll).
export const getRestaurantsPage = async (
  query: RestaurantQuery = {},
): Promise<RestaurantPage> => {
  const { data } = await API.get("/restaurants", { params: query });
  return {
    restaurants: data.restaurants,
    total: data.total ?? data.restaurants.length,
    page: data.page ?? 1,
    pages: data.pages ?? 1,
  };
};

// First page only (up to 50 restaurants). Use getRestaurantsPage for more.
export const getAllRestaurants = async (
  query: RestaurantQuery = {},
): Promise<Restaurant[]> => (await getRestaurantsPage(query)).restaurants;

// Every restaurant, fetched page by page (100 per request, at most maxPages requests)
export const getEveryRestaurant = async (
  query: Omit<RestaurantQuery, "page" | "limit"> = {},
  maxPages = 10,
): Promise<Restaurant[]> => {
  const all: Restaurant[] = [];
  for (let page = 1; page <= maxPages; page++) {
    const result = await getRestaurantsPage({ ...query, page, limit: 100 });
    all.push(...result.restaurants);
    if (page >= result.pages) break;
  }
  return all;
};
export const getRestaurantImageUrls = (images?: string[]): string[] =>
  (images ?? [])
    .map((url) => resolveImageUrl(url))
    .filter((url): url is string => !!url);

export const resolveImageUrl = (url?: string): string | undefined => {
  if (!url) return undefined;
  let result = url.trim();

  // Unwrap Google Images "imgres" links
  if (result.includes("google.com/imgres")) {
    const match = result.match(/[?&]imgurl=([^&]+)/i);
    if (match) {
      try {
        result = decodeURIComponent(match[1]);
      } catch {
        // keep the original link if decoding fails
      }
    }
  }

  // Cloudinary: serve an optimised format and quality
  if (
    result.includes("res.cloudinary.com") &&
    result.includes("/upload/") &&
    !result.includes("f_auto")
  ) {
    result = result.replace("/upload/", "/upload/f_auto,q_auto/");
  }

  return result.replace(/^http:\/\//i, "https://");
};

export const fetchFeaturedRestaurants = async (): Promise<
  FeaturedRestaurant[]
> => {
  try {
    const response = await API.get("/restaurants/featured");

    return response.data.restaurants;
  } catch (error: any) {
    throw new Error(
      error?.response?.data?.message || "Failed to fetch featured restaurants",
    );
  }
};

export const updateRestaurant = async (
  id: string,
  changes: Partial<NewRestaurant>,
): Promise<Restaurant> => {
  const token = await SecureStore.getItemAsync("authToken");
  if (!token) throw new Error("You must be logged in");

  try {
    const response = await API.put(`/restaurants/${id}`, changes, {
      headers: { Authorization: `Bearer ${token}` },
    });
    return response.data.restaurant;
  } catch (error: any) {
    throw new Error(
      error?.response?.data?.message || "Could not update restaurant",
    );
  }
};
// Seats left for a date and time. null means the restaurant has no seat limit.
export const getSeatsLeft = async (
  restaurantId: string,
  date: string,
  time: string,
): Promise<number | null> => {
  const response = await API.get(`/restaurants/${restaurantId}/seats`, {
    params: { date, time },
  });
  return response.data.seatsLeft;
};

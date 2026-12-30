import * as SecureStore from "expo-secure-store";
import type { Coordinates } from "../utils/location";
import { API_URL, fetchWithTimeout } from "./config";

export type TravelMode = "car" | "walk";
type Position = [number, number]; // [longitude, latitude]

export type RouteStep = {
  text: string;
  distance: number; // meters
  type: number; // left, right, straight...
  at: Position;
};

export type Route = {
  distance: number; // meters
  duration: number; // seconds
  line: Position[];
  steps: RouteStep[];
};

/** The way from the customer to a restaurant. */
export const getDirections = async (
  restaurantId: string,
  from: Coordinates,
  mode: TravelMode,
): Promise<Route> => {
  const token = await SecureStore.getItemAsync("authToken");
  if (!token) throw new Error("Please log in to see directions.");

  const response = await fetchWithTimeout(`${API_URL}/directions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ restaurantId, ...from, mode }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Could not load directions.");
  }
  return data.route;
};
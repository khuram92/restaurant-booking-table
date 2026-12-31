import { router } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { getMyRestaurant } from "../api/restaurantApi";

type LoginResult = { token: string; role?: string; user?: { role?: string } };

/** Saves the login and opens the right home screen for this kind of account. */
export const startSession = async (data: LoginResult, remember: boolean) => {
  if (!data?.token) throw new Error("Login response was invalid");
  const role = (data.role || data.user?.role || "customer").toLowerCase();

  await SecureStore.setItemAsync("authToken", data.token);
  await SecureStore.setItemAsync("userRole", role);
  await SecureStore.setItemAsync(
    "rememberMePreference",
    remember ? "true" : "false",
  );

  if (role === "admin") {
    router.replace("/admin/adminDashboard");
  } else if (role === "restaurant") {
    const restaurant = await getMyRestaurant();
    router.replace(
      restaurant
        ? "/restaurant/restaurantDashboard"
        : "/restaurant/createRestaurant",
    );
  } else {
    router.replace("/home");
  }
};
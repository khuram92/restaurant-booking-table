import * as Location from "expo-location";
import { useFocusEffect } from "expo-router";
import { useCallback, useState, useSyncExternalStore } from "react";
import { Alert } from "react-native";
import {
  getSharedLocation,
  subscribeToLocation,
  updateSharedLocation,
} from "./sharedLocation";

// Already allowed before? Then find the phone quietly, without a popup
const updateQuietly = async () => {
  try {
    const { granted } = await Location.getForegroundPermissionsAsync();
    if (granted) await updateSharedLocation();
  } catch {
    // No location: the app still works, just without distances
  }
};

/** The customer's location, the same on every screen. Only findMe() asks for permission. */
export const useMyLocation = () => {
  const myLocation = useSyncExternalStore(
    subscribeToLocation,
    getSharedLocation,
    getSharedLocation,
  );
  const [locating, setLocating] = useState(false);

  // Every time the screen opens or comes back
  useFocusEffect(
    useCallback(() => {
      void updateQuietly();
    }, []),
  );

    const locate = async (always: boolean): Promise<boolean> => {
    try {
      setLocating(true);
      await updateSharedLocation(always);
      return true;
    } catch (error) {
      Alert.alert(
        "Could not get your location",
        error instanceof Error ? error.message : "Please try again.",
      );
      return false;
    } finally {
      setLocating(false);
    }
  };

  /** Returns true if we know where the customer is. */
  const findMe = async (): Promise<boolean> =>
    getSharedLocation() ? true : locate(false);

  /** Finds the phone again, even if we did so a moment ago. */
  const refreshLocation = () => locate(true);

  return { myLocation, locating, findMe, refreshLocation };
};
import * as Location from "expo-location";
import { useEffect, useState } from "react";
import { Alert } from "react-native";
import { getCurrentLocation, type Coordinates } from "./location";

/** The customer's location. Only asks for permission when findMe() is called. */
export const useMyLocation = () => {
  const [myLocation, setMyLocation] = useState<Coordinates | null>(null);
  const [locating, setLocating] = useState(false);

  // Already allowed before? Then get it quietly, without a popup
  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const { granted } = await Location.getForegroundPermissionsAsync();
        if (!granted) return;
        const here = await getCurrentLocation();
        if (active) setMyLocation(here);
      } catch {
        // No location: the app still works, just without distances
      }
    };
    void load();

    return () => {
      active = false;
    };
  }, []);

  /** Returns true if we know where the customer is. */
  const findMe = async (): Promise<boolean> => {
    if (myLocation) return true;
    try {
      setLocating(true);
      setMyLocation(await getCurrentLocation());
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

  return { myLocation, locating, findMe };
};

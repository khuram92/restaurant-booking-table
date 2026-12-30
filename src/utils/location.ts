import * as Location from "expo-location";

export type Coordinates = { latitude: number; longitude: number };

/** Asks for permission, then returns where the phone is. Throws a readable error if it can't. */
export const getCurrentLocation = async (
  accuracy: Location.Accuracy = Location.Accuracy.Balanced,
): Promise<Coordinates> => {
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) {
    throw new Error("Please allow location access in your phone settings.");
  }
  if (!(await Location.hasServicesEnabledAsync())) {
    throw new Error("Please turn on location on your phone.");
  }

  const { coords } = await Location.getCurrentPositionAsync({ accuracy });
  return { latitude: coords.latitude, longitude: coords.longitude };
};

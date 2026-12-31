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


export const getPlaceName = async (
  place: Coordinates,
): Promise<string | null> => {
  try {
    const [address] = await Location.reverseGeocodeAsync(place);
    if (!address) return null;

    // From small to large, without empty or repeated parts
    const parts = [
      address.street,
      address.district ?? address.subregion,
      address.city ?? address.region,
    ].filter((part): part is string => !!part?.trim());
    return [...new Set(parts)].join(", ") || null;
  } catch {
    return null; // no internet, or the phone has no address service
  }
};

export const findAddress = async (
  address: string,
): Promise<Coordinates | null> => {
  // Android only looks up addresses with location permission
  const { granted } = await Location.requestForegroundPermissionsAsync();
  if (!granted) {
    throw new Error("Please allow location access in your phone settings.");
  }
  const [place] = await Location.geocodeAsync(address);
  return place
    ? { latitude: place.latitude, longitude: place.longitude }
    : null;
};
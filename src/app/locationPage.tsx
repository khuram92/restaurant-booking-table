import {
  getEveryRestaurant,
  resolveImageUrl,
  type Restaurant,
} from "@/api/restaurantApi";
import NavigationBar from "@/components/navigationBar";
import { withDistance } from "@/utils/distance";
import { useMyLocation } from "@/utils/useMyLocation";
import { isOpenNow } from "@/utils/validation";
import { Ionicons } from "@expo/vector-icons";
import {
  Camera,
  Map,
  Marker,
  type CameraRef,
  type InitialViewState,
} from "@maplibre/maplibre-react-native";
import { router } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const CLOSE_ZOOM = 13;

type Place = Restaurant & {
  latitude: number;
  longitude: number;
  distance?: string;
};

const hasLocation = (r: Restaurant): r is Place =>
  typeof r.latitude === "number" && typeof r.longitude === "number";

/** Where the map starts: around all restaurants, or Pakistan if there are none. */
const getStartView = (places: Place[]): InitialViewState => {
  if (places.length === 0) return { center: [69.35, 30.38], zoom: 4.5 };

  const lngs = places.map((p) => p.longitude);
  const lats = places.map((p) => p.latitude);
  const west = Math.min(...lngs);
  const east = Math.max(...lngs);
  const south = Math.min(...lats);
  const north = Math.max(...lats);

  // All in one small area: a box this tiny would zoom in too far
  if (east - west < 0.02 && north - south < 0.02) {
    return {
      center: [(west + east) / 2, (south + north) / 2],
      zoom: CLOSE_ZOOM,
    };
  }
  return {
    bounds: [west, south, east, north],
    padding: { top: 60, right: 60, bottom: 60, left: 60 },
  };
};

const PlaceCard = ({
  place,
  onClose,
}: {
  place: Place;
  onClose: () => void;
}) => {
  const image = resolveImageUrl(place.images?.[0]);
  const open = isOpenNow(place.openingTime, place.closingTime);

  const openDirections = () =>
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${place.latitude},${place.longitude}`,
    ).catch(() => Alert.alert("Could not open directions", "Please try again."));

  return (
    <View
      className="absolute bottom-4 left-4 right-4 rounded-2xl bg-white p-4"
      style={{ elevation: 6 }}>
      <View className="flex-row">
        {image ? (
          <Image source={{ uri: image }} className="h-20 w-20 rounded-xl" />
        ) : (
          <View className="h-20 w-20 items-center justify-center rounded-xl bg-blue-50">
            <Ionicons name="restaurant" size={28} color="#143d7b" />
          </View>
        )}

        <View className="ml-3 flex-1">
          <Text numberOfLines={1} className="pr-8 text-lg font-bold text-black">
            {place.name}
          </Text>
          <Text numberOfLines={1} className="text-sm text-gray-700">
            {place.cuisines || "Various"}
          </Text>
          <View className="mt-1 flex-row items-center">
            <Ionicons name="star" size={14} color="#143d7b" />
            <Text className="ml-1 text-sm text-black">
              {(place.rating || 0).toFixed(1)} ({place.reviewCount || 0})
            </Text>
            {place.distance && (
              <Text className="ml-3 text-sm text-black">{place.distance}</Text>
            )}
          </View>
          {open !== null && (
            <Text
              className={`mt-1 text-sm font-semibold ${
                open ? "text-green-700" : "text-red-700"
              }`}>
              {open ? "Open now" : "Closed now"}
            </Text>
          )}
        </View>
      </View>

      <Pressable
        onPress={onClose}
        accessibilityRole="button"
        accessibilityLabel="Close"
        className="absolute right-1 top-1 h-11 w-11 items-center justify-center">
        <Ionicons name="close" size={22} color="#374151" />
      </Pressable>

      <View className="mt-3 flex-row gap-3">
        <Pressable
          onPress={openDirections}
          accessibilityRole="button"
          className="flex-1 items-center rounded-full border border-[#143d7b] py-3">
          <Text className="font-semibold text-[#143d7b]">Directions</Text>
        </Pressable>
        <Pressable
          onPress={() =>
            router.push({ pathname: "/bookAtable", params: { id: place._id } })
          }
          accessibilityRole="button"
          className="flex-1 items-center rounded-full bg-[#143d7b] py-3">
          <Text className="font-semibold text-white">View restaurant</Text>
        </Pressable>
      </View>
    </View>
  );
};

export default function LocationPage() {
  const cameraRef = useRef<CameraRef>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[] | null>(null); // null = not loaded
  const [failed, setFailed] = useState(false);
  const [mapFailed, setMapFailed] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { myLocation, locating, findMe } = useMyLocation();

  const load = useCallback(async () => {
    try {
      setFailed(false);
      setRestaurants(await getEveryRestaurant());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const places = withDistance(
    (restaurants ?? []).filter(hasLocation),
    myLocation,
    false,
  );
  const selected = places.find((p) => p._id === selectedId);

  // Move to the customer as soon as we know where they are
  useEffect(() => {
    if (!myLocation) return;
    cameraRef.current?.flyTo({
      center: [myLocation.longitude, myLocation.latitude],
      zoom: CLOSE_ZOOM,
      duration: 1000,
    });
  }, [myLocation]);

  const goToMe = () => {
    if (!myLocation) {
      void findMe(); // the effect above then moves the map
      return;
    }
    cameraRef.current?.flyTo({
      center: [myLocation.longitude, myLocation.latitude],
      zoom: CLOSE_ZOOM,
      duration: 800,
    });
  };

  return (
    <View className="flex-1 bg-white">
      <View className="px-4 pb-3 pt-16">
        <Text className="text-2xl font-bold text-[#143d7b]">
          Find a restaurant
        </Text>
        {restaurants && (
          <Text className="mt-1 text-sm text-gray-700">
            {places.length === 0
              ? "No restaurants have added their location yet."
              : `${places.length} on the map. Tap one to see it.`}
          </Text>
        )}
      </View>

      <View className="flex-1">
        {restaurants ? (
          <>
            <Map
              style={{ flex: 1 }}
              mapStyle={MAP_STYLE}
              attribution
              attributionPosition={{ top: 8, left: 8 }}
              logo={false}
              touchPitch={false}
              onDidFinishLoadingMap={() => setMapFailed(false)}
              onDidFailLoadingMap={() => setMapFailed(true)}>
              <Camera
                ref={cameraRef}
                initialViewState={
                  myLocation
                    ? {
                        center: [myLocation.longitude, myLocation.latitude],
                        zoom: CLOSE_ZOOM,
                      }
                    : getStartView(places)
                }
              />

              {places.map((place) => (
                <Marker
                  key={place._id}
                  id={place._id}
                  lngLat={[place.longitude, place.latitude]}
                  anchor="bottom"
                  onPress={() => setSelectedId(place._id)}>
                  <View accessible accessibilityLabel={place.name}>
                    <Ionicons
                      name="location"
                      size={place._id === selectedId ? 52 : 40}
                      color={place._id === selectedId ? "#dc2626" : "#143d7b"}
                    />
                  </View>
                </Marker>
              ))}

              {myLocation && (
                <Marker
                  id="me"
                  lngLat={[myLocation.longitude, myLocation.latitude]}>
                  <View
                    accessible
                    accessibilityLabel="You are here"
                    className="h-5 w-5 rounded-full border-2 border-white bg-blue-500"
                  />
                </Marker>
              )}
            </Map>

            {mapFailed && (
              <View className="absolute left-4 right-4 top-12 rounded-xl bg-red-50 p-3">
                <Text className="text-center text-red-800">
                  The map could not load. Check your internet connection.
                </Text>
              </View>
            )}

            <Pressable
              onPress={goToMe}
              disabled={locating}
              accessibilityRole="button"
              accessibilityLabel="Show my location"
              className="absolute right-4 top-4 h-12 w-12 items-center justify-center rounded-full bg-white"
              style={{ elevation: 5 }}>
              {locating ? (
                <ActivityIndicator color="#143d7b" />
              ) : (
                <Ionicons name="locate" size={24} color="#143d7b" />
              )}
            </Pressable>

            {selected && (
              <PlaceCard
                key={selected._id}
                place={selected}
                onClose={() => setSelectedId(null)}
              />
            )}
          </>
        ) : failed ? (
          <View className="flex-1 items-center justify-center px-6">
            <Ionicons name="cloud-offline-outline" size={48} color="#9ca3af" />
            <Text className="mt-3 text-center text-base text-gray-700">
              Could not load restaurants.
            </Text>
            <Pressable
              onPress={() => void load()}
              accessibilityRole="button"
              className="mt-4 rounded-full bg-[#143d7b] px-6 py-3">
              <Text className="font-semibold text-white">Retry</Text>
            </Pressable>
          </View>
        ) : (
          <View className="flex-1 items-center justify-center">
            <ActivityIndicator size="large" color="#143d7b" />
          </View>
        )}
      </View>

      <NavigationBar />
    </View>
  );
}
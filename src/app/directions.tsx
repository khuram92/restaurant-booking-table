import {
  getDirections,
  type Route,
  type RouteStep,
  type TravelMode,
} from "@/api/directionsApi";
import { getRestaurantById, type Restaurant } from "@/api/restaurantApi";
import { useMyLocation } from "@/utils/useMyLocation";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  UserLocation,
  type CameraRef,
} from "@maplibre/maplibre-react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const MAP_PADDING = { top: 60, right: 50, bottom: 50, left: 50 };

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// The numbers openrouteservice uses for each kind of turn
const STEP_ICONS: Record<number, IconName> = {
  0: "arrow-left-top",
  1: "arrow-right-top",
  2: "arrow-left-top",
  3: "arrow-right-top",
  4: "arrow-top-left",
  5: "arrow-top-right",
  7: "rotate-right",
  8: "rotate-right",
  9: "arrow-u-down-left",
  10: "flag-checkered",
  12: "arrow-top-left",
  13: "arrow-top-right",
};

const formatTime = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

const formatDistance = (meters: number) => {
  const rounded = Math.max(10, Math.round(meters / 10) * 10);
  if (rounded < 1000) return `${rounded} m`;
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
};

/** A box around the whole route: [west, south, east, north] */
const getBounds = (line: Route["line"]): [number, number, number, number] =>
  line.reduce<[number, number, number, number]>(
    ([west, south, east, north], [lng, lat]) => [
      Math.min(west, lng),
      Math.min(south, lat),
      Math.max(east, lng),
      Math.max(north, lat),
    ],
    [180, 90, -180, -90],
  );

const ModeButton = ({
  icon,
  label,
  selected,
  onPress,
}: {
  icon: "car" | "walk";
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    className={`min-h-[44px] flex-1 flex-row items-center justify-center rounded-full ${
      selected ? "bg-[#143d7b]" : "bg-gray-100"
    }`}>
    <Ionicons name={icon} size={18} color={selected ? "white" : "#143d7b"} />
    <Text
      className={`ml-2 font-semibold ${selected ? "text-white" : "text-[#143d7b]"}`}>
      {label}
    </Text>
  </Pressable>
);

const StepRow = ({
  step,
  onPress,
}: {
  step: RouteStep;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    className="flex-row items-center border-t border-gray-100 py-3">
    <MaterialCommunityIcons
      name={STEP_ICONS[step.type] ?? "arrow-up"}
      size={24}
      color="#143d7b"
    />
    <Text className="mx-3 flex-1 text-base text-black">{step.text}</Text>
    {step.distance > 0 && (
      <Text className="text-sm text-gray-700">
        {formatDistance(step.distance)}
      </Text>
    )}
  </Pressable>
);

export default function Directions() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const cameraRef = useRef<CameraRef>(null);
  const { myLocation, locating, findMe } = useMyLocation();

  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [mode, setMode] = useState<TravelMode>("car");
  const [loaded, setLoaded] = useState<{
    mode: TravelMode;
    route: Route;
  } | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0); // goes up when Retry is tapped
  const [showSteps, setShowSteps] = useState(false);

  const route = loaded?.mode === mode ? loaded.route : null;

  // Directions need a starting point, so ask for it straight away
  useEffect(() => {
    void findMe();
  }, []);

  useEffect(() => {
    let active = true;
    getRestaurantById(id)
      .then((data) => active && setRestaurant(data))
      .catch(() => active && setError("Could not load this restaurant."));
    return () => {
      active = false;
    };
  }, [id, attempt]);

  useEffect(() => {
    if (!myLocation) return;
    let active = true; // ignore a late answer for an old choice
    getDirections(id, myLocation, mode)
      .then((result) => {
        if (!active) return;
        setError("");
        setLoaded({ mode, route: result });
        cameraRef.current?.fitBounds(getBounds(result.line), {
          padding: MAP_PADDING,
          duration: 800,
        });
      })
      .catch((e) => {
        if (!active) return;
        setError(
          e instanceof Error ? e.message : "Could not load directions.",
        );
      });
    return () => {
      active = false;
    };
  }, [id, myLocation, mode, attempt]);

  const changeMode = (next: TravelMode) => {
    setError("");
    setMode(next);
  };

  const retry = () => {
    setError("");
    setAttempt((n) => n + 1);
  };

  const showWholeRoute = () => {
    if (!route) return;
    cameraRef.current?.fitBounds(getBounds(route.line), {
      padding: MAP_PADDING,
      duration: 800,
    });
  };

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/locationPage");
  };

  const latitude = restaurant?.latitude;
  const longitude = restaurant?.longitude;
  const hasPlace = latitude !== undefined && longitude !== undefined;

  const openGoogleMaps = () =>
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}` +
        `&travelmode=${mode === "car" ? "driving" : "walking"}`,
    ).catch(() => Alert.alert("Could not open Google Maps", "Please try again."));

  return (
    <View className="flex-1 bg-white">
      <View className="flex-row items-center px-4 pb-3 pt-14">
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-11 w-11 justify-center">
          <Ionicons name="arrow-back" size={24} color="#143d7b" />
        </Pressable>
        <View className="flex-1">
          <Text className="text-sm text-gray-700">Directions to</Text>
          <Text numberOfLines={1} className="text-xl font-bold text-[#143d7b]">
            {restaurant?.name ?? "..."}
          </Text>
        </View>
      </View>

      <View className="flex-1">
        {hasPlace && myLocation ? (
          <>
            <Map
              style={{ flex: 1 }}
              mapStyle={MAP_STYLE}
              attribution
              attributionPosition={{ top: 8, left: 8 }}
              logo={false}
              touchPitch={false}>
              <Camera
                ref={cameraRef}
                initialViewState={{
                  bounds: getBounds([
                    [myLocation.longitude, myLocation.latitude],
                    [longitude, latitude],
                  ]),
                  padding: MAP_PADDING,
                }}
              />

              {route && (
                <GeoJSONSource
                  id="route"
                  data={{
                    type: "Feature",
                    properties: {},
                    geometry: { type: "LineString", coordinates: route.line },
                  }}>
                  <Layer
                    id="route-border"
                    type="line"
                    layout={{ "line-cap": "round", "line-join": "round" }}
                    paint={{ "line-color": "#ffffff", "line-width": 9 }}
                  />
                  <Layer
                    id="route-line"
                    type="line"
                    layout={{ "line-cap": "round", "line-join": "round" }}
                    paint={{ "line-color": "#2563eb", "line-width": 5 }}
                  />
                </GeoJSONSource>
              )}

              <Marker
                id="restaurant"
                lngLat={[longitude, latitude]}
                anchor="bottom">
                <View accessible accessibilityLabel={restaurant?.name}>
                  <Ionicons name="location" size={40} color="#dc2626" />
                </View>
              </Marker>
              <UserLocation />
            </Map>

            {route && (
              <Pressable
                onPress={showWholeRoute}
                accessibilityRole="button"
                accessibilityLabel="Show the whole route"
                className="absolute right-4 top-4 h-12 w-12 items-center justify-center rounded-full bg-white"
                style={{ elevation: 5 }}>
                <Ionicons name="scan-outline" size={24} color="#143d7b" />
              </Pressable>
            )}
          </>
        ) : (
          <View className="flex-1 items-center justify-center px-6">
            {restaurant && !hasPlace ? (
              <Text className="text-center text-base text-gray-700">
                This restaurant hasn't added its map location yet.
              </Text>
            ) : restaurant && !myLocation && !locating ? (
              <>
                <Text className="text-center text-base text-gray-700">
                  We need your location to show the way.
                </Text>
                <Pressable
                  onPress={() => void findMe()}
                  accessibilityRole="button"
                  className="mt-4 rounded-full bg-[#143d7b] px-6 py-3">
                  <Text className="font-semibold text-white">
                    Use my location
                  </Text>
                </Pressable>
              </>
            ) : (
              !error && <ActivityIndicator size="large" color="#143d7b" />
            )}
          </View>
        )}
      </View>

      <View className="border-t border-gray-200 px-4 pb-8 pt-3">
        <View className="flex-row gap-3">
          <ModeButton
            icon="car"
            label="Drive"
            selected={mode === "car"}
            onPress={() => changeMode("car")}
          />
          <ModeButton
            icon="walk"
            label="Walk"
            selected={mode === "walk"}
            onPress={() => changeMode("walk")}
          />
        </View>

        {error ? (
          <View className="mt-3 flex-row items-center rounded-xl bg-red-50 p-3">
            <Text className="flex-1 text-red-800">{error}</Text>
            <Pressable
              onPress={retry}
              hitSlop={8}
              accessibilityRole="button"
              className="ml-3">
              <Text className="font-bold text-[#143d7b]">Retry</Text>
            </Pressable>
          </View>
        ) : route ? (
          <>
            <View className="mt-3 flex-row items-center">
              <View className="flex-1">
                <Text className="text-2xl font-bold text-black">
                  {formatTime(route.duration)}
                </Text>
                <Text className="text-sm text-gray-700">
                  {formatDistance(route.distance)}
                  {mode === "car" ? ", without traffic" : ""}
                </Text>
              </View>
              <Pressable
                onPress={() => setShowSteps((shown) => !shown)}
                accessibilityRole="button"
                accessibilityState={{ expanded: showSteps }}
                className="min-h-[44px] flex-row items-center rounded-full border border-[#143d7b] px-4">
                <Text className="mr-1 font-semibold text-[#143d7b]">
                  {showSteps ? "Hide steps" : "Show steps"}
                </Text>
                <Ionicons
                  name={showSteps ? "chevron-down" : "chevron-up"}
                  size={16}
                  color="#143d7b"
                />
              </Pressable>
            </View>

            {showSteps && (
              <ScrollView className="mt-3" style={{ maxHeight: 240 }}>
                {route.steps.map((step, index) => (
                  <StepRow
                    key={index}
                    step={step}
                    onPress={() =>
                      cameraRef.current?.flyTo({
                        center: step.at,
                        zoom: 16,
                        duration: 800,
                      })
                    }
                  />
                ))}
              </ScrollView>
            )}
            <Text className="mt-2 text-xs text-gray-600">
              © openrouteservice by HeiGIT | Data from OpenStreetMap
            </Text>
          </>
        ) : (
          hasPlace &&
          myLocation && (
            <View className="mt-3 flex-row items-center">
              <ActivityIndicator color="#143d7b" />
              <Text className="ml-3 text-gray-700">Finding the way...</Text>
            </View>
          )
        )}

        {hasPlace && (
          <Pressable
            onPress={openGoogleMaps}
            accessibilityRole="button"
            className="mt-3 flex-row items-center justify-center py-2">
            <Ionicons name="open-outline" size={16} color="#143d7b" />
            <Text className="ml-2 font-semibold text-[#143d7b]">
              Open in Google Maps
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}
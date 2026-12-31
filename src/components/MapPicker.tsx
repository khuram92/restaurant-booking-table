import { Ionicons } from "@expo/vector-icons";
import {
  Camera,
  Map,
  type CameraRef,
  type MapRef,
} from "@maplibre/maplibre-react-native";
import { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  findAddress,
  getCurrentLocation,
  getPlaceName,
  type Coordinates,
} from "../utils/location";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/liberty";
const STREET_ZOOM = 17;
const MIN_ZOOM = 15; // further out, the pin can't be exact
const PAKISTAN = { center: [69.35, 30.38] as [number, number], zoom: 4.5 };

type Props = {
  value: Coordinates | null; // where the pin starts
  address?: string; // already typed in the form
  onPick: (place: Coordinates) => void;
  onClose: () => void;
};

/** A full-screen map with a pin in the middle. Moving the map moves the place. */
export default function MapPicker({ value, address, onPick, onClose }: Props) {
  const mapRef = useRef<MapRef>(null);
  const cameraRef = useRef<CameraRef>(null);
  const lastMove = useRef(0);

  const [search, setSearch] = useState(address ?? "");
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [closeEnough, setCloseEnough] = useState(value !== null);
  const [busy, setBusy] = useState<"search" | "locate" | null>(null);

  const goTo = (place: Coordinates) =>
    cameraRef.current?.flyTo({
      center: [place.longitude, place.latitude],
      zoom: STREET_ZOOM,
      duration: 1000,
    });

  const run = async (
    kind: "search" | "locate",
    find: () => Promise<Coordinates | null>,
  ) => {
    Keyboard.dismiss();
    try {
      setBusy(kind);
      const place = await find();
      if (place) goTo(place);
      else {
        Alert.alert(
          "Address not found",
          "Try the area and city, like Gulberg Lahore. Then move the map to the exact place.",
        );
      }
    } catch (error) {
      Alert.alert(
        kind === "search"
          ? "Could not search"
          : "Could not get your location",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setBusy(null);
    }
  };

  const handleSearch = () => {
    if (search.trim()) void run("search", () => findAddress(search.trim()));
  };

  // The map stopped moving: name the place under the pin
  const onMoved = async ([longitude, latitude]: number[], zoom: number) => {
    const move = ++lastMove.current;
    setCloseEnough(zoom >= MIN_ZOOM);
    if (zoom < MIN_ZOOM) {
      setPlaceName(null);
      return;
    }
    const name = await getPlaceName({ latitude, longitude });
    if (move === lastMove.current) setPlaceName(name); // not moved again since
  };

  const handleUse = async () => {
    try {
      const center = await mapRef.current?.getCenter();
      if (!center) throw new Error("The map is still loading.");
      const [longitude, latitude] = center;
      // 6 decimals is about 10 centimeters
      onPick({
        latitude: Number(latitude.toFixed(6)),
        longitude: Number(longitude.toFixed(6)),
      });
      onClose();
    } catch (error) {
      Alert.alert(
        "Could not use this place",
        error instanceof Error ? error.message : "Please try again.",
      );
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 bg-white">
        <View className="px-4 pb-3 pt-14">
          <View className="mb-3 flex-row items-center">
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close the map"
              className="h-11 w-11 justify-center">
              <Ionicons name="close" size={26} color="#143d7b" />
            </Pressable>
            <Text className="text-xl font-bold text-[#143d7b]">
              Where is your restaurant?
            </Text>
          </View>

          <View className="flex-row items-center rounded-full bg-gray-100 pl-4">
            <TextInput
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={handleSearch}
              placeholder="Search an address or area"
              placeholderTextColor="#6b7280"
              returnKeyType="search"
              className="flex-1 py-3 text-base text-black"
            />
            <Pressable
              onPress={handleSearch}
              disabled={busy !== null}
              accessibilityRole="button"
              accessibilityLabel="Search"
              className="h-12 w-12 items-center justify-center">
              {busy === "search" ? (
                <ActivityIndicator color="#143d7b" />
              ) : (
                <Ionicons name="search" size={20} color="#143d7b" />
              )}
            </Pressable>
          </View>
        </View>

        <View className="flex-1">
          <Map
            ref={mapRef}
            style={{ flex: 1 }}
            mapStyle={MAP_STYLE}
            androidView="texture"
            attribution
            attributionPosition={{ top: 8, left: 8 }}
            logo={false}
            touchPitch={false}
            touchRotate={false}
            onRegionDidChange={({ nativeEvent }) =>
              void onMoved(nativeEvent.center, nativeEvent.zoom)
            }>
            <Camera
              ref={cameraRef}
              initialViewState={
                value
                  ? {
                      center: [value.longitude, value.latitude],
                      zoom: STREET_ZOOM,
                    }
                  : PAKISTAN
              }
            />
          </Map>

          {/* The pin stays still. Its tip is exactly the middle of the map */}
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center">
            <Ionicons
              name="location"
              size={48}
              color="#dc2626"
              style={{ marginBottom: 48 }}
            />
          </View>

          <Pressable
            onPress={() => void run("locate", () => getCurrentLocation())}
            disabled={busy !== null}
            accessibilityRole="button"
            accessibilityLabel="Go to my location"
            className="absolute bottom-4 right-4 h-12 w-12 items-center justify-center rounded-full bg-white"
            style={{ elevation: 5 }}>
            {busy === "locate" ? (
              <ActivityIndicator color="#143d7b" />
            ) : (
              <Ionicons name="locate" size={24} color="#143d7b" />
            )}
          </Pressable>
        </View>

        <View className="border-t border-gray-200 px-4 pb-8 pt-4">
          <Text className="mb-3 text-center text-base text-black">
            {!closeEnough
              ? "Zoom in, then move the map until the pin is on your restaurant."
              : (placeName ?? "Move the map until the pin is on your restaurant.")}
          </Text>
          <Pressable
            onPress={() => void handleUse()}
            disabled={!closeEnough}
            accessibilityRole="button"
            accessibilityState={{ disabled: !closeEnough }}
            className={`items-center rounded-full py-4 ${
              closeEnough ? "bg-[#143d7b]" : "bg-gray-400"
            }`}>
            <Text className="text-base font-bold text-white">
              Use this place
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
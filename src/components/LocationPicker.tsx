import { Ionicons } from "@expo/vector-icons";
import { Accuracy } from "expo-location";
import { useState } from "react";
import { ActivityIndicator, Alert, Pressable, Text, View } from "react-native";
import { getCurrentLocation, type Coordinates } from "../utils/location";
import MapPicker from "./MapPicker";

type Props = {
  value: Coordinates | null;
  address?: string; // fills the map's search box
  onChange: (value: Coordinates) => void;
};

export default function LocationPicker({ value, address, onChange }: Props) {
  const [loading, setLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);

  const pickCurrent = async () => {
    try {
      setLoading(true);
      onChange(await getCurrentLocation(Accuracy.High));
    } catch (error) {
      Alert.alert(
        "Could not get your location",
        error instanceof Error ? error.message : "Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-semibold text-gray-900">
        Map location
      </Text>
      <Text className="mb-2 text-xs text-gray-600">
        Customers use this to find you nearby and to get directions.
      </Text>

      <Pressable
        onPress={() => setShowMap(true)}
        accessibilityRole="button"
        className="flex-row items-center justify-center rounded-lg bg-[#143d7b] py-3">
        <Ionicons name="map" size={18} color="white" />
        <Text className="ml-2 font-semibold text-white">
          {value ? "Check or change on the map" : "Choose on the map"}
        </Text>
      </Pressable>

      <Pressable
        onPress={pickCurrent}
        disabled={loading}
        accessibilityRole="button"
        className="mt-2 flex-row items-center justify-center rounded-lg border border-[#143d7b] bg-blue-50 py-3">
        {loading ? (
          <ActivityIndicator color="#143d7b" />
        ) : (
          <>
            <Ionicons name="locate" size={18} color="#143d7b" />
            <Text className="ml-2 font-semibold text-[#143d7b]">
              I'm at the restaurant now
            </Text>
          </>
        )}
      </Pressable>

      {value && (
        <View className="mt-2 flex-row items-center">
          <Ionicons name="checkmark-circle" size={18} color="#15803d" />
          <Text className="ml-1 text-sm text-green-800">Location set</Text>
        </View>
      )}

      {showMap && (
        <MapPicker
          value={value}
          address={address}
          onPick={onChange}
          onClose={() => setShowMap(false)}
        />
      )}
    </View>
  );
}
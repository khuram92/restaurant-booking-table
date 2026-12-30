import { Ionicons } from "@expo/vector-icons";
import { Accuracy } from "expo-location";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  Text,
  View,
} from "react-native";
import { getCurrentLocation, type Coordinates } from "../utils/location";

type Props = {
  value: Coordinates | null;
  onChange: (value: Coordinates) => void;
};

export default function LocationPicker({ value, onChange }: Props) {
  const [loading, setLoading] = useState(false);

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

  const openMap = () => {
    if (!value) return;
    Linking.openURL(
      `https://www.google.com/maps/search/?api=1&query=${value.latitude},${value.longitude}`,
    ).catch(() => Alert.alert("Could not open the map", "Please try again."));
  };

  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-semibold text-gray-900">
        Map location
      </Text>
      <Text className="mb-2 text-xs text-gray-600">
        Tap this while you are at the restaurant, so customers nearby can find
        it.
      </Text>

      <Pressable
        onPress={pickCurrent}
        disabled={loading}
        accessibilityRole="button"
        className="flex-row items-center justify-center rounded-lg border border-[#143d7b] bg-blue-50 py-3">
        {loading ? (
          <ActivityIndicator color="#143d7b" />
        ) : (
          <>
            <Ionicons name="locate" size={18} color="#143d7b" />
            <Text className="ml-2 font-semibold text-[#143d7b]">
              {value
                ? "Update to my current location"
                : "Use my current location"}
            </Text>
          </>
        )}
      </Pressable>

      {value && (
        <View className="mt-2 flex-row items-center justify-between">
          <View className="flex-row items-center">
            <Ionicons name="checkmark-circle" size={18} color="#15803d" />
            <Text className="ml-1 text-sm text-green-800">Location added</Text>
          </View>
          <Pressable onPress={openMap} hitSlop={8} accessibilityRole="button">
            <Text className="text-sm font-semibold text-[#143d7b]">
              Check on map
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

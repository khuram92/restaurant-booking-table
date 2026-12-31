import { Ionicons } from "@expo/vector-icons";
import { Pressable, Text, View } from "react-native";
import type { Restaurant } from "../api/restaurantApi";

type Props = {
  restaurant: Pick<Restaurant, "latitude" | "longitude">;
  onPress: () => void;
};

/** Tells owners what they miss without a map location. Hidden once it's set. */
export default function LocationReminder({ restaurant, onPress }: Props) {
  if (restaurant.latitude != null && restaurant.longitude != null) return null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      className="mb-4 flex-row items-center rounded-2xl bg-orange-50 p-4">
      <Ionicons name="location" size={24} color="#9a3412" />
      <View className="mx-3 flex-1">
        <Text className="text-base font-bold text-orange-900">
          Customers can't find you on the map
        </Text>
        <Text className="mt-0.5 text-sm text-orange-900">
          Add your location to show in Nearby and give directions.
        </Text>
      </View>
      <Ionicons name="chevron-forward" size={20} color="#9a3412" />
    </Pressable>
  );
}
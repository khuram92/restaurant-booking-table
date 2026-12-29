import { Text, View } from "react-native";
import type { Booking } from "../api/bookingApi";
import { formatPrice } from "../api/menuApi";

/** The food ordered with a booking. Shows nothing if there isn't any. */
export default function FoodOrder({
  booking,
}: {
  booking: Pick<Booking, "items" | "foodTotal">;
}) {
  const items = booking.items ?? [];
  if (items.length === 0) return null;

  return (
    <View className="rounded-2xl bg-gray-100 p-4">
      <Text className="mb-2 text-lg font-bold text-[#143d7b]">Food order</Text>
      {items.map((item) => (
        <View key={item.menuItem} className="mb-1 flex-row">
          <Text className="w-12 font-bold text-black">{item.quantity} x</Text>
          <Text className="flex-1 text-black">{item.name}</Text>
          <Text className="ml-2 text-black">
            {formatPrice(item.price * item.quantity)}
          </Text>
        </View>
      ))}
      <View className="mt-2 flex-row justify-between border-t border-gray-300 pt-2">
        <Text className="font-bold text-black">Total (pay at the restaurant)</Text>
        <Text className="font-bold text-[#143d7b]">
          {formatPrice(booking.foodTotal ?? 0)}
        </Text>
      </View>
    </View>
  );
}
import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import { Image, Text, View } from "react-native";
import type { Booking } from "../api/bookingApi";
import { formatPrice } from "../api/menuApi";
import { resolveImageUrl } from "../api/restaurantApi";

type OrderItem = NonNullable<Booking["items"]>[number];

const DishPhoto = ({ url }: { url?: string }) => {
  const [failed, setFailed] = useState(false);
  const uri = resolveImageUrl(url);

  if (!uri || failed) {
    return (
      <View className="h-16 w-16 items-center justify-center rounded-xl bg-blue-50">
        <Ionicons name="fast-food-outline" size={24} color="#143d7b" />
      </View>
    );
  }
  return (
    <Image
      source={{ uri }}
      resizeMode="cover"
      onError={() => setFailed(true)}
      className="h-16 w-16 rounded-xl"
    />
  );
};

const DishRow = ({ item }: { item: OrderItem }) => (
  <View className="flex-row items-center border-t border-gray-100 py-3">
    <DishPhoto url={item.image} />

    <View className="mx-3 flex-1">
      <Text numberOfLines={2} className="text-base font-semibold text-black">
        {item.name}
      </Text>
      <Text className="mt-0.5 text-sm text-gray-600">
        {formatPrice(item.price)} each
      </Text>
    </View>

    <View className="items-end">
      <Text className="text-base font-bold text-[#143d7b]">
        x{item.quantity}
      </Text>
      <Text className="mt-0.5 text-sm font-semibold text-black">
        {formatPrice(item.price * item.quantity)}
      </Text>
    </View>
  </View>
);

/** The food ordered with a booking. Shows nothing if there isn't any. */
export default function FoodOrder({
  booking,
}: {
  booking: Pick<
    Booking,
    "items" | "foodTotal" | "foodDiscount" | "discountPercent"
  >;
}) {
  const items = booking.items ?? [];
  if (items.length === 0) return null;

  const count = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <View className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <View className="flex-row items-center px-4 py-3">
        <Ionicons name="restaurant" size={20} color="#143d7b" />
        <Text className="ml-2 flex-1 text-lg font-bold text-[#143d7b]">
          Food order
        </Text>
        <Text className="text-sm text-gray-600">
          {count} {count === 1 ? "item" : "items"}
        </Text>
      </View>

      <View className="px-4">
        {items.map((item) => (
          <DishRow key={item.menuItem} item={item} />
        ))}
      </View>
      {!!booking.foodDiscount && (
        <View className="flex-row justify-between border-t border-gray-100 px-4 py-3">
          <Text className="text-base text-green-800">
            Discount ({booking.discountPercent}%)
          </Text>
          <Text className="text-base font-semibold text-green-800">
            - {formatPrice(booking.foodDiscount)}
          </Text>
        </View>
      )}

      <View className="flex-row items-center justify-between bg-blue-50 px-4 py-3">
        <View>
          <Text className="text-base font-bold text-black">Total</Text>
          <Text className="text-sm text-gray-700">Pay at the restaurant</Text>
        </View>
        <Text className="text-xl font-bold text-[#143d7b]">
          {formatPrice(booking.foodTotal ?? 0)}
        </Text>
      </View>
    </View>
  );
}

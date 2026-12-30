import { formatPrice, getMenu, type MenuItem } from "@/api/menuApi";
import { getRestaurantById } from "@/api/restaurantApi";
import MenuList from "@/components/MenuList";
import { getDiscountPercent } from "@/utils/discount";
import { getOrder, parseFood, type FoodQuantities } from "@/utils/foodOrder";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const MAX_QUANTITY = 100; // same limit as the server

export default function ChooseFood() {
  // Everything chosen on the booking screen, passed on to the confirmation
  const booking = useLocalSearchParams<{
    restaurantId: string;
    date: string;
    food?: string;
  }>();
  const { restaurantId, date } = booking;

  const [menu, setMenu] = useState<MenuItem[] | null>(null); // null = not loaded
  const [discountPercent, setDiscountPercent] = useState(0);
  const [failed, setFailed] = useState(false);
  const [quantities, setQuantities] = useState<FoodQuantities>(() =>
    parseFood(booking.food),
  );

  const load = useCallback(async () => {
    try {
      setFailed(false);
      const [items, restaurant] = await Promise.all([
        getMenu(restaurantId),
        getRestaurantById(restaurantId),
      ]);
      setDiscountPercent(getDiscountPercent(new Date(date), restaurant));
      setMenu(items.filter((item) => item.isAvailable));
    } catch {
      setFailed(true);
    }
  }, [restaurantId, date]);

  useEffect(() => {
    void load();
  }, [load]);

  const change = (id: string, by: number) =>
    setQuantities((current) => ({
      ...current,
      [id]: Math.min(MAX_QUANTITY, Math.max(0, (current[id] ?? 0) + by)),
    }));

  const order = getOrder(menu ?? [], quantities, discountPercent);

  const someMissing =
    menu !== null &&
    Object.values(parseFood(booking.food)).filter((q) => q > 0).length >
      getOrder(menu, parseFood(booking.food)).lines.length;

  const goOn = () => {
    const food = Object.fromEntries(
      order.lines.map((line) => [line.item._id, line.quantity]),
    );
    router.push({
      pathname: "/bookingConfirmation",
      params: { ...booking, food: JSON.stringify(food) },
    });
  };

  const renderStepper = (item: MenuItem) => {
    const quantity = quantities[item._id] ?? 0;

    if (quantity === 0) {
      return (
        <Pressable
          onPress={() => change(item._id, 1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`Add ${item.name}`}
          className="rounded-full border border-[#143d7b] px-5 py-2">
          <Text className="font-semibold text-[#143d7b]">Add</Text>
        </Pressable>
      );
    }

    return (
      <View className="flex-row items-center">
        <Pressable
          onPress={() => change(item._id, -1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`One less ${item.name}`}
          className="h-9 w-9 items-center justify-center rounded-full bg-gray-200">
          <Ionicons name="remove" size={20} color="#143d7b" />
        </Pressable>
        <Text className="w-10 text-center text-base font-bold text-black">
          {quantity}
        </Text>
        <Pressable
          onPress={() => change(item._id, 1)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`One more ${item.name}`}
          className="h-9 w-9 items-center justify-center rounded-full bg-[#143d7b]">
          <Ionicons name="add" size={20} color="white" />
        </Pressable>
      </View>
    );
  };

  return (
    <View className="flex-1 bg-white px-4 pt-16">
      <View className="mb-2 flex-row items-center">
        <Pressable
          onPress={() => router.back()}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="mr-3 h-10 w-10 items-center justify-center">
          <Ionicons name="arrow-back" size={24} color="#143d7b" />
        </Pressable>
        <Text className="text-2xl font-bold text-[#143d7b]">
          Order food in advance
        </Text>
      </View>
      <Text className="mb-4 text-sm text-gray-700">
        Optional. Your food will be ready when you arrive, and you pay at the
        restaurant.
      </Text>
      {discountPercent > 0 && (
        <View className="mb-4 flex-row items-center rounded-lg bg-green-50 p-3">
          <Ionicons name="pricetag" size={18} color="#166534" />
          <Text className="ml-2 flex-1 font-semibold text-green-800">
            {discountPercent}% off all food on this day
          </Text>
        </View>
      )}
      {someMissing && (
        <Text className="mb-4 rounded-lg bg-yellow-50 p-3 text-yellow-900">
          Some dishes from your last order aren't available now.
        </Text>
      )}
      {menu ? (
        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 16 }}>
          <MenuList items={menu} renderAction={renderStepper} />
        </ScrollView>
      ) : (
        <View className="flex-1 items-center justify-center">
          {failed ? (
            <Pressable
              onPress={() => void load()}
              accessibilityRole="button"
              className="items-center p-6">
              <Text className="text-black">Could not load the menu.</Text>
              <Text className="mt-1 font-semibold text-[#143d7b]">
                Tap to try again
              </Text>
            </Pressable>
          ) : (
            <ActivityIndicator size="large" color="#143d7b" />
          )}
        </View>
      )}

      <View className="border-t border-gray-200 pb-8 pt-3">
        {order.count > 0 && (
          <View className="mb-3 flex-row justify-between">
            <Text className="text-base text-black">
              {order.count} {order.count === 1 ? "item" : "items"}
            </Text>
            <Text className="text-base font-bold text-[#143d7b]">
              {order.discount > 0 && (
                <Text className="font-normal text-gray-600 line-through">
                  {formatPrice(order.subtotal)}
                </Text>
              )}
              {order.discount > 0 && "  "}
              {formatPrice(order.total)}
            </Text>
          </View>
        )}
        <Pressable
          onPress={goOn}
          accessibilityRole="button"
          className="items-center rounded-full bg-[#143d7b] py-4">
          <Text className="text-base font-bold text-white">
            {order.count > 0 ? "Continue" : "Continue without food"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

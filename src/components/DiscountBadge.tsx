import { Text, View } from "react-native";
import { hasDiscount, type Discount } from "../utils/discount";

/** "20% off" on a restaurant's photo. Shows nothing without a discount. */
export default function DiscountBadge({ restaurant }: { restaurant: Discount }) {
  if (!hasDiscount(restaurant)) return null;

  return (
    <View className="absolute left-2 top-2 rounded-lg bg-red-700 px-2 py-0.5">
      <Text className="text-xs font-bold text-white">
        {restaurant.discountPercent}% off
      </Text>
    </View>
  );
}
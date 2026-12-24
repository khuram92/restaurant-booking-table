import { Ionicons } from "@expo/vector-icons";
import type { ReactNode } from "react";
import { Image, Text, View } from "react-native";
import { formatPrice, groupByCategory, type MenuItem } from "../api/menuApi";
import { resolveImageUrl } from "../api/restaurantApi";

type Props = {
  items: MenuItem[];
  // Something to show beside the price, e.g. an "Add" button
  renderAction?: (item: MenuItem) => ReactNode;
};

/** A menu grouped by category. Use it inside a ScrollView. */
export default function MenuList({ items, renderAction }: Props) {
  return (
    <View>
      {groupByCategory(items).map((group) => (
        <View key={group.title} className="mb-4">
          <Text className="mb-2 text-lg font-bold text-black">
            {group.title}
          </Text>

          {group.data.map((item) => (
            <View
              key={item._id}
              className="mb-3 flex-row rounded-2xl border border-gray-200 bg-white p-3">
              {item.image ? (
                <Image
                  source={{ uri: resolveImageUrl(item.image) }}
                  className="h-20 w-20 rounded-xl"
                />
              ) : (
                <View className="h-20 w-20 items-center justify-center rounded-xl bg-blue-50">
                  <Ionicons
                    name="fast-food-outline"
                    size={28}
                    color="#143d7b"
                  />
                </View>
              )}

              <View className="ml-3 flex-1">
                <Text className="text-base font-bold text-gray-900">
                  {item.name}
                </Text>
                {!!item.description && (
                  <Text className="mt-0.5 text-sm text-gray-600">
                    {item.description}
                  </Text>
                )}
                <View className="mt-1 flex-row items-center justify-between">
                  <Text className="text-base font-bold text-[#143d7b]">
                    {formatPrice(item.price)}
                  </Text>
                  {renderAction?.(item)}
                </View>
              </View>
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}
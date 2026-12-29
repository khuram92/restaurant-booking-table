import {
  deleteMenuItem,
  formatPrice,
  getMenu,
  groupByCategory,
  saveCategoryOrder,
  updateMenuItem,
  type MenuItem,
} from "@/api/menuApi";
import { getMyRestaurant, resolveImageUrl } from "@/api/restaurantApi";
import MenuItemForm from "@/components/MenuItemForm";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Pressable,
  RefreshControl,
  SectionList,
  Switch,
  Text,
  View,
} from "react-native";

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

const ItemCard = ({
  item,
  onEdit,
  onDelete,
  onToggle,
}: {
  item: MenuItem;
  onEdit: () => void;
  onDelete: () => void;
  onToggle: (value: boolean) => void;
}) => (
  <View className="mb-3 rounded-2xl border border-gray-200 bg-white p-3">
    <View className={`flex-row ${item.isAvailable ? "" : "opacity-50"}`}>
      {item.image ? (
        <Image
          source={{ uri: resolveImageUrl(item.image) }}
          className="h-20 w-20 rounded-xl"
        />
      ) : (
        <View className="h-20 w-20 items-center justify-center rounded-xl bg-blue-50">
          <Ionicons name="fast-food-outline" size={28} color="#143d7b" />
        </View>
      )}
      <View className="ml-3 flex-1">
        <Text className="text-base font-bold text-gray-900">{item.name}</Text>
        {!!item.description && (
          <Text numberOfLines={2} className="mt-0.5 text-sm text-gray-600">
            {item.description}
          </Text>
        )}
        <Text className="mt-1 text-base font-bold text-[#143d7b]">
          {formatPrice(item.price)}
        </Text>
      </View>
    </View>

    <View className="mt-2 flex-row items-center border-t border-gray-100 pt-2">
      <Switch
        value={item.isAvailable}
        onValueChange={onToggle}
        accessibilityLabel={`${item.name} is available`}
        trackColor={{ true: "#143d7b", false: "#d1d5db" }}
        thumbColor="white"
      />
      <Text className="ml-1 flex-1 text-sm text-gray-700">
        {item.isAvailable ? "Available" : "Hidden from customers"}
      </Text>
      <Pressable
        onPress={onEdit}
        accessibilityRole="button"
        accessibilityLabel={`Edit ${item.name}`}
        className="h-11 w-11 items-center justify-center">
        <Ionicons name="create-outline" size={22} color="#143d7b" />
      </Pressable>
      <Pressable
        onPress={onDelete}
        accessibilityRole="button"
        accessibilityLabel={`Delete ${item.name}`}
        className="h-11 w-11 items-center justify-center">
        <Ionicons name="trash-outline" size={22} color="#dc2626" />
      </Pressable>
    </View>
  </View>
);
const MoveButton = ({
  direction,
  category,
  disabled,
  onPress,
}: {
  direction: "up" | "down";
  category: string;
  disabled: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    disabled={disabled}
    accessibilityRole="button"
    accessibilityLabel={`Move ${category} ${direction}`}
    accessibilityState={{ disabled }}
    className={`ml-2 h-11 w-11 items-center justify-center rounded-full bg-blue-50 ${
      disabled ? "opacity-30" : ""
    }`}>
    <Ionicons name={`arrow-${direction}`} size={20} color="#143d7b" />
  </Pressable>
);

export default function RestaurantMenu() {
  const [items, setItems] = useState<MenuItem[] | null>(null); // null = not loaded
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [movingCategory, setMovingCategory] = useState(false);
  // undefined = form closed, null = adding, an item = editing it
  const [editing, setEditing] = useState<MenuItem | null | undefined>(
    undefined,
  );

  const load = useCallback(async () => {
    try {
      setError("");
      const restaurant = await getMyRestaurant();
      if (!restaurant) throw new Error("Create your restaurant first.");
      setItems(await getMenu(restaurant._id));
    } catch (e) {
      setError(errorText(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const putItem = (saved: MenuItem) =>
    setItems((current) => {
      const list = current ?? [];
      // Keep its place in the list, so the categories don't jump around
      return list.some((i) => i._id === saved._id)
        ? list.map((i) => (i._id === saved._id ? saved : i))
        : [...list, saved];
    });

  const groups = groupByCategory(items ?? []);

  const moveCategory = async (index: number, by: 1 | -1) => {
    const before = items;
    const next = [...groups];
    [next[index], next[index + by]] = [next[index + by], next[index]];

    setItems(next.flatMap((g) => g.data)); // show it straight away
    setMovingCategory(true);
    try {
      await saveCategoryOrder(next.map((g) => g.title));
    } catch (e) {
      setItems(before); // put it back if it failed
      Alert.alert("Could not move the category", errorText(e));
    } finally {
      setMovingCategory(false);
    }
  };

  const toggleAvailable = async (item: MenuItem, isAvailable: boolean) => {
    putItem({ ...item, isAvailable }); // show it straight away
    try {
      putItem(await updateMenuItem(item._id, { isAvailable }));
    } catch (e) {
      putItem(item); // put it back if it failed
      Alert.alert("Could not update", errorText(e));
    }
  };

  const confirmDelete = (item: MenuItem) =>
    Alert.alert(`Delete ${item.name}?`, "This can't be undone.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await deleteMenuItem(item._id);
            setItems((current) =>
              (current ?? []).filter((i) => i._id !== item._id),
            );
          } catch (e) {
            Alert.alert("Could not delete", errorText(e));
          }
        },
      },
    ]);

  return (
    <View className="flex-1 bg-white px-4 pt-16">
      <View className="mb-4 flex-row items-center justify-between">
        <Text className="text-2xl font-bold text-[#143d7b]">My Menu</Text>
        {items && (
          <Pressable
            onPress={() => setEditing(null)}
            accessibilityRole="button"
            className="flex-row items-center rounded-full bg-[#143d7b] px-4 py-2.5">
            <Ionicons name="add" size={20} color="white" />
            <Text className="ml-1 font-semibold text-white">Add item</Text>
          </Pressable>
        )}
      </View>

      {items ? (
        <SectionList
          sections={groupByCategory(items)}
          keyExtractor={(item) => item._id}
          renderSectionHeader={({ section }) => {
            const index = groups.findIndex((g) => g.title === section.title);
            return (
              <View className="flex-row items-center bg-white py-2">
                <Text className="flex-1 text-lg font-bold text-gray-900">
                  {section.title}
                </Text>
                {groups.length > 1 && (
                  <>
                    <MoveButton
                      direction="up"
                      category={section.title}
                      disabled={movingCategory || index === 0}
                      onPress={() => void moveCategory(index, -1)}
                    />
                    <MoveButton
                      direction="down"
                      category={section.title}
                      disabled={movingCategory || index === groups.length - 1}
                      onPress={() => void moveCategory(index, 1)}
                    />
                  </>
                )}
              </View>
            );
          }}
          renderItem={({ item }) => (
            <ItemCard
              item={item}
              onEdit={() => setEditing(item)}
              onDelete={() => confirmDelete(item)}
              onToggle={(value) => void toggleAvailable(item, value)}
            />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          ListEmptyComponent={
            <View className="items-center px-6 pt-24">
              <Ionicons name="restaurant-outline" size={56} color="#9ca3af" />
              <Text className="mt-4 text-lg font-bold text-gray-900">
                Your menu is empty
              </Text>
              <Text className="mt-1 text-center text-sm text-gray-600">
                Tap Add item to add your first dish.
              </Text>
            </View>
          }
        />
      ) : error ? (
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="cloud-offline-outline" size={48} color="#9ca3af" />
          <Text className="mt-3 text-center text-base text-gray-700">
            {error}
          </Text>
          <Pressable
            onPress={() => void load()}
            accessibilityRole="button"
            className="mt-4 rounded-full bg-[#143d7b] px-6 py-3">
            <Text className="font-semibold text-white">Retry</Text>
          </Pressable>
        </View>
      ) : (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#143d7b" />
        </View>
      )}

      {editing !== undefined && (
        <MenuItemForm
          item={editing}
          categories={(items ?? []).map((i) => i.category)}
          onSaved={(saved) => {
            putItem(saved);
            setEditing(undefined);
          }}
          onClose={() => setEditing(undefined)}
        />
      )}
    </View>
  );
}

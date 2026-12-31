import LocationReminder from "@/components/LocationReminder";
import RestaurantForm, { restaurantToForm } from "@/components/RestaurantForm";
import { isRestaurantOpen } from "@/utils/closedDays";
import { describeDiscount } from "@/utils/discount";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import {
  getMyRestaurant,
  getRestaurantImageUrls,
  resolveImageUrl,
  updateRestaurant,
  type NewRestaurant,
  type Restaurant,
} from "../../api/restaurantApi";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const keepStoredImages = (stored: string[] = [], edited: string[]) => {
  const originals = new Map<string, string>();
  stored.forEach((raw) => {
    const resolved = resolveImageUrl(raw);
    if (resolved) originals.set(resolved, raw);
  });
  return edited.map((url) => originals.get(url) ?? url);
};

const Pill = ({ text }: { text: string }) => (
  <View className="mb-1 mr-2 rounded-2xl border border-blue-200 bg-blue-100 px-4 py-2">
    <Text className="text-base text-gray-900">{text}</Text>
  </View>
);

const Row = ({
  icon,
  label,
  value,
  actionIcon,
  onPress,
}: {
  icon: IconName;
  label: string;
  value: string | string[];
  actionIcon?: IconName;
  onPress?: () => void;
}) => {
  const items = (Array.isArray(value) ? value : [value]).filter(
    (v) => v && v.trim(),
  );

  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : undefined}
      className="mb-3 flex-row items-center">
      <Ionicons name={icon} size={20} color="#143d7b" />

      <View className="ml-3 flex-1 gap-1">
        <Text className="mb-1 text-xm text-gray-600">{label}:</Text>
        <View className="flex-row flex-wrap">
          {items.length ? (
            items.map((t, i) => <Pill key={`${t}-${i}`} text={t} />)
          ) : (
            <Pill text="Not added" />
          )}
        </View>
      </View>

      {onPress && actionIcon && (
        <Ionicons name={actionIcon} size={20} color="#143d7b" />
      )}
    </Pressable>
  );
};
const RestaurantProfile = () => {
  const [restaurant, setRestaurant] = useState<Restaurant | null | undefined>(
    undefined,
  );
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { edit } = useLocalSearchParams<{ edit?: string }>();
  const [editing, setEditing] = useState(edit === "1");
  const [saving, setSaving] = useState(false);
  const [photoIndex, setPhotoIndex] = useState(0);
  const open = restaurant ? isRestaurantOpen(restaurant) : false;
  const cuisines = String(restaurant?.cuisines ?? "")
    .split(/[,|]/)
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 4);
  const [brokenPhotos, setBrokenPhotos] = useState<string[]>([]);
  const rating = restaurant?.rating || 0;
  const load = useCallback(async () => {
    try {
      setRestaurant(await getMyRestaurant());
    } catch {
      setRestaurant(undefined);
    } finally {
      setLoading(false);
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

  const handleSave = async (payload: NewRestaurant) => {
    if (!restaurant) return;

    try {
      setSaving(true);
      const updated = await updateRestaurant(restaurant._id, {
        ...payload,
        images: keepStoredImages(restaurant.images, payload.images),
      });
      setRestaurant(updated);
      setPhotoIndex(0);
      setEditing(false);
      Alert.alert("Saved", "Your restaurant details were updated.");
    } catch (error) {
      Alert.alert(
        "Could not save",
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  const header = (
    <View className="flex-row items-center justify-center px-4 pb-3 pt-16">
      <Text className="text-2xl text-center font-bold text-[#143d7b]">
        {editing ? "Edit Restaurant" : "My Restaurant"}
      </Text>
    </View>
  );

  if (loading) {
    return (
      <View className="flex-1 bg-white">
        {header}
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#143d7b" />
        </View>
      </View>
    );
  }

  if (restaurant === undefined) {
    return (
      <View className="flex-1 bg-white">
        {header}
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="cloud-offline-outline" size={48} color="#9ca3af" />
          <Text className="mt-3 text-center text-base text-gray-700">
            Could not load your restaurant.
          </Text>
          <Pressable
            onPress={() => {
              setLoading(true);
              void load();
            }}
            className="mt-4 rounded-full bg-[#143d7b] px-6 py-2">
            <Text className="font-semibold text-white">Retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (restaurant === null) {
    return (
      <View className="flex-1 bg-white">
        {header}
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="restaurant-outline" size={56} color="#d1d5db" />
          <Text className="mt-3 text-lg font-bold text-gray-900">
            No restaurant yet
          </Text>
          <Text className="mt-1 text-center text-gray-500">
            Create your restaurant to start receiving bookings.
          </Text>
          <Pressable
            onPress={() => router.push("/restaurant/createRestaurant")}
            className="mt-4 rounded-full bg-[#143d7b] px-8 py-3">
            <Text className="font-semibold text-white">Create restaurant</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  if (editing) {
    return (
      <View className="flex-1 bg-white">
        {header}
        <RestaurantForm
          initial={restaurantToForm(restaurant)}
          submitLabel="Save changes"
          submitting={saving}
          onSubmit={handleSave}
          onCancel={() => setEditing(false)}
        />
      </View>
    );
  }

  const photos = getRestaurantImageUrls(restaurant.images);
  const cover = photos[photoIndex];
  const showCover = !!cover && !brokenPhotos.includes(cover);
  const initial = restaurant.name?.trim().charAt(0).toUpperCase() || "?";
  const disabled = restaurant.isActive === false;
  const address = [restaurant.address, restaurant.city, restaurant.province]
    .filter(Boolean)
    .join(", ");

  const callRestaurant = () =>
    Linking.openURL(`tel:${restaurant.phone.replace(/\s/g, "")}`).catch(() =>
      Alert.alert("Could not call", "No phone app is available."),
    );

  //   const openMaps = () =>
  //     Linking.openURL(
  //       `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`,
  //     ).catch(() => Alert.alert("Could not open maps", "No maps app is available."));

  return (
    <View className="flex-1 bg-white">
      {header}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }>
        {disabled ? (
          <View className="mx-4 mb-3 flex-row items-center rounded-xl bg-orange-50 p-3">
            <Ionicons name="alert-circle" size={20} color="#EA580C" />
            <Text className="ml-2 flex-1 text-sm text-orange-800">
              An admin has switched your restaurant off. Customers can't see or
              book it.
            </Text>
          </View>
        ) : (
          <View className="mx-4 mb-3 flex-row items-center">
            <View className="flex-row items-center rounded-full bg-green-50 px-4 py-2">
              <View className="h-2.5 w-2.5 rounded-full bg-[#143d7b]" />
              <Text className="ml-2 text-sm font-semibold text-green-800">
                Active
              </Text>
            </View>

            {open !== null && (
              <View
                className={`ml-2 flex-row items-center rounded-full px-4 py-2 ${
                  open ? "bg-emerald-100" : "bg-gray-200"
                }`}>
                <Ionicons
                  name="time-outline"
                  size={16}
                  color={open ? "#143d7b" : "#374151"}
                />
                <Text
                  className={`ml-1 text-sm font-semibold ${
                    open ? "text-[#143d7b]" : "text-gray-700"
                  }`}>
                  {open ? "Open now" : "Closed now"}
                </Text>
              </View>
            )}
          </View>
        )}
        <View className="mx-4">
          <LocationReminder
            restaurant={restaurant}
            onPress={() => setEditing(true)}
          />
        </View>
        <View className="mx-4 h-52 overflow-hidden rounded-3xl bg-[#143d7b]">
          {showCover ? (
            <Image
              source={{ uri: cover }}
              resizeMode="cover"
              onError={() => setBrokenPhotos((cur) => [...cur, cover])}
              className="h-full w-full"
            />
          ) : (
            <View className="flex-1 items-center justify-center">
              <Text className="text-8xl font-bold text-white opacity-40">
                {initial}
              </Text>
            </View>
          )}

          <View
            pointerEvents="none"
            className="absolute bottom-0 left-0 right-0">
            <View className="bg-black/45 px-4 pb-4 pt-1">
              <Text numberOfLines={1} className="text-2xl font-bold text-white">
                {restaurant.name}
              </Text>
              {cuisines.length > 0 && (
                <View className="mt-1 flex-row flex-wrap">
                  {cuisines.map((c) => (
                    <View
                      key={c}
                      className="mb-1 mr-2 rounded-full bg-white/25 px-3 py-1">
                      <Text className="text-xs font-semibold text-white">
                        {c}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        </View>

        {photos.length > 1 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3"
            contentContainerStyle={{ paddingHorizontal: 16 }}>
            {photos.map((uri, index) => (
              <Pressable
                key={uri}
                onPress={() => setPhotoIndex(index)}
                accessibilityRole="button"
                accessibilityLabel={`Show photo ${index + 1}`}
                className={`mr-2 overflow-hidden rounded-xl border-2 ${
                  index === photoIndex
                    ? "border-[#143d7b]"
                    : "border-transparent"
                }`}>
                <Image source={{ uri }} className="h-16 w-16" />
              </Pressable>
            ))}
          </ScrollView>
        )}

        <View className="mx-4 mt-4 flex gap-3">
          <View className="flex-1 flex-row items-center justify-center rounded-2xl bg-amber-50 py-4">
            <View className="flex-row gap-1 items-center">
              <Pressable
                onPress={() => router.push("/restaurant/restaurantReviews")}
                accessibilityRole="button"
                accessibilityLabel="Open reviews"
                className="flex-1 flex-row items-center justify-center rounded-2xl bg-amber-50 py-4 active:opacity-70">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Ionicons
                    key={star}
                    name={star <= Math.round(rating) ? "star" : "star-outline"}
                    size={20}
                    color={star <= Math.round(rating) ? "#143d7b" : "#143d7b"}
                  />
                ))}
                <Text className="px-2 font-semibold text-[#143d7b]">
                  {rating.toFixed(1)}
                </Text>
                <Text className="ml-1 text-sm text-gray-900">
                  ({restaurant.reviewCount ?? 0})
                </Text>
              </Pressable>
            </View>
          </View>
          <View className="flex-1 flex-row items-center justify-center rounded-2xl bg-blue-50 py-4">
            <Ionicons name="people" size={20} color="#143d7b" />
            <Text className="ml-2 text-lg font-bold text-gray-900">
              {restaurant.availableSeats ?? 0}
            </Text>
            <Text className="ml-1 text-sm text-gray-900">seats Avaliable</Text>
          </View>
        </View>

        {/* Details */}
        <View className="mx-4 mt-4 rounded-2xl border border-gray-100 bg-white px-4 gap-2">
          <Row
            icon="location-outline"
            label="Address "
            value={address}

            // onPress={address ? openMaps : undefined}
          />
          <Row
            icon="call-outline"
            label="Phone "
            value={restaurant.phone || ""}

            onPress={restaurant.phone ? callRestaurant : undefined}
          />
          <Row
            icon="time-outline"
            label="Opening hours"
            value={
              restaurant.openingTime && restaurant.closingTime
                ? [
                    `Opens ${restaurant.openingTime}`,
                    `Closes ${restaurant.closingTime}`,
                  ]
                : []
            }
          />
          <Row
            icon="pricetag-outline"
            label="Food discount"
            value={describeDiscount(restaurant) ?? "No discount"}
            actionIcon="chevron-forward"
            onPress={() => router.push("/restaurant/restaurantDiscount")}
          />
          <Row
            icon="home-outline"
            label="Seating types"
            value={restaurant.seatingTypes ?? []}
          />
          <Row
            icon="layers-outline"
            label="Floors"
            value={restaurant.floorNumbers ?? []}
          />
        </View>
        <View className="mx-4 mt-4 rounded-2xl border border-gray-100 bg-white p-4">
          <Text className="mb-2 text-lg font-bold text-[#143d7b]">About</Text>
          <Text className="text-base leading-6 text-gray-700">
            {restaurant.description ||
              "No description yet. Tap Edit details to add one."}
          </Text>
        </View>
      </ScrollView>
      <View className="border-t border-gray-100 bg-white px-4 p-3">
        <Pressable
          onPress={() => setEditing(true)}
          accessibilityRole="button"
          className="flex-row items-center justify-center rounded-full bg-[#143d7b] py-4 active:opacity-90">
          <Ionicons name="create-outline" size={18} color="white" />
          <Text className="ml-2 text-lg font-bold text-white">
            Edit details
          </Text>
        </Pressable>
      </View>
    </View>
  );
};

export default RestaurantProfile;

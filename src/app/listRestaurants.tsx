import { getEveryRestaurant } from "@/api/restaurantApi";
import { isRestaurantOpen } from "@/utils/closedDays";
import { sortByPopular } from "@/utils/pickRestaurants";
import { uniqueNames } from "@/utils/validation";
import { Ionicons } from "@expo/vector-icons";
import {
  Link,
  router,
  useFocusEffect,
  useLocalSearchParams,
} from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

import DiscountBadge from "@/components/DiscountBadge";
import { hasDiscount } from "@/utils/discount";
import NavigationBar from "@/components/navigationBar";
import NotificationBell from "@/components/NotificationBell";
import { NEARBY_KM, withDistance } from "@/utils/distance";
import { useMyLocation } from "@/utils/useMyLocation";
import { Searchbar } from "react-native-paper";
import { getFavorites, toggleFavorite } from "../api/favoritesApi";
import { resolveImageUrl } from "../api/restaurantApi";
type Restaurant = {
  _id: string;
  name: string;
  cuisines: string;
  city: string;
  province: string;
  images: string[];
  rating: number;
  reviewCount: number;
  latitude?: number;
  longitude?: number;
  distance?: string;
  openingTime?: string;
  closingTime?: string;
  closedWeekdays?: number[];
  closedDates?: string[];
  discountPercent?: number;
  discountWeekdays?: number[];
  discountUntil?: string;
};

const RATING_OPTIONS = [0, 3, 4, 4.5]; // 0 = any rating

const FilterChip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    className={`rounded-full border px-4 py-2 ${
      selected ? "border-[#143d7b] bg-[#143d7b]" : "border-gray-300 bg-white"
    }`}>
    <Text className={selected ? "text-white" : "text-black"}>{label}</Text>
  </Pressable>
);

const Stars = ({ rating }: { rating: number }) => (
  <View className="flex-row items-center">
    {[1, 2, 3, 4, 5].map((star) => (
      <Ionicons
        key={star}
        name="star"
        size={14}
        color={star <= Math.round(rating) ? "#143d7b" : "#e5e7eb"}
        style={{ marginRight: 2 }}
      />
    ))}
  </View>
);

const RestaurantCard = ({
  item,
  isFavorite,
  onToggleFavorite,
}: {
  item: Restaurant;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = resolveImageUrl(item.images?.[0]);

  return (
    <Pressable
      onPress={() =>
        router.push({
          pathname: "/bookAtable",
          params: { id: item._id },
        })
      }
      className="mb-4 flex-row border-b border-gray-100 bg-white pb-4">
      <View className="relative h-32 w-32 items-center justify-center overflow-hidden rounded-2xl bg-emerald-100">
        {imageUrl && !imageFailed ? (
          <Image
            source={{ uri: imageUrl }}
            resizeMode="cover"
            className="h-full w-full"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Text className="text-5xl font-bold text-emerald-700">
            {item.name?.trim().charAt(0).toUpperCase() || "?"}
          </Text>
        )}
        <DiscountBadge restaurant={item} />
        {item.distance && (
          <View className="absolute bottom-2 right-2 rounded-lg bg-[#143d7b] px-2 py-0.5">
            <Text className="text-xs font-bold text-white">
              {item.distance}
            </Text>
          </View>
        )}
      </View>

      <View className="flex-1 justify-between px-3 py-1">
        <View className="flex-row items-start justify-between">
          <Text
            numberOfLines={1}
            className="flex-1 text-lg font-bold text-gray-900">
            {item.name}
          </Text>
          <Pressable onPress={() => onToggleFavorite(item._id)} className="p-1">
            <Ionicons
              name={isFavorite ? "heart" : "heart-outline"}
              size={24}
              color={isFavorite ? "#143d7b" : "#9ca3af"}
            />
          </Pressable>
        </View>

        <Text numberOfLines={1} className="text-sm text-black">
          {item.cuisines || "Various"}
        </Text>

        <View className="flex-row items-center gap-1">
          <Stars rating={item.rating || 0} />
          <Text className="text-sm font-semibold text-[#143d7b]">
            {(item.rating || 0).toFixed(1)}
          </Text>
          <Text className="text-sm text-black">({item.reviewCount || 0})</Text>
        </View>

        <Text numberOfLines={1} className="text-xs text-black">
          {[item.city, item.province].filter(Boolean).join(", ") ||
            "Location unavailable"}
        </Text>
      </View>
    </Pressable>
  );
};

export default function ListRestaurants() {
    const { sort, show, tab } = useLocalSearchParams<{
    sort?: string;
    show?: string;
    tab?: string;
  }>();
  const [popularFirst, setPopularFirst] = useState(sort === "popular");
  const [discountOnly, setDiscountOnly] = useState(show === "discounts");
  const [search, setSearch] = useState("");
  const [cuisines, setCuisines] = useState<string[]>(["All"]);
  const [selectedCuisine, setSelectedCuisine] = useState("All");
    const { myLocation, locating, findMe } = useMyLocation();
  // Opens on Nearby when the customer came from Nearby on Home
  const [activeTab, setActiveTab] = useState<"Nearby" | "All">(
    tab === "nearby" && myLocation ? "Nearby" : "All",
  );

  const showNearby = async () => {
    if (await findMe()) setActiveTab("Nearby");
  };
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedCity, setSelectedCity] = useState("All");
  const [minRating, setMinRating] = useState(0);
  const [openOnly, setOpenOnly] = useState(false);
  const getStoredToken = async (): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync("authToken");
    } catch (error) {
      console.error("Error reading auth token:", error);
      return null;
    }
  };

  const loadData = async () => {
    try {
      const token = await getStoredToken();

      const restaurantsData = await getEveryRestaurant();
      setRestaurants(restaurantsData);

      // "Italian, BBQ" becomes two separate options
      const uniqueCuisines = uniqueNames(
        restaurantsData.flatMap((r) => (r.cuisines ?? "").split(/[,|]/)),
      );
      setCuisines(["All", ...uniqueCuisines]);

      if (token) {
        const userFavorites = await getFavorites(token);
        setFavoriteIds(userFavorites.map((favorite) => favorite._id));
      } else {
        setFavoriteIds([]);
      }
    } catch (error) {
      console.error("Failed to load restaurant data:", error);
    } finally {
      setLoading(false);
    }
  };

   useFocusEffect(
    useCallback(() => {
      void loadData();
    }, []),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData();
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleFavorite = async (restaurantId: string) => {
    try {
      const token = await getStoredToken();

      if (!token) {
        Alert.alert(
          "Authentication required",
          "Please log in to manage favorites.",
        );
        return;
      }

      const response = await toggleFavorite(token, restaurantId);
      const restaurant = restaurants.find((r) => r._id === restaurantId);
      const restaurantName = restaurant?.name ?? "Restaurant";

      setFavoriteIds((previous) =>
        response.isFavorite
          ? previous.includes(restaurantId)
            ? previous
            : [...previous, restaurantId]
          : previous.filter((id) => id !== restaurantId),
      );

      Alert.alert(
        response.isFavorite ? "Added to favorites" : "Removed from favorites",
        response.isFavorite
          ? `"${restaurantName}" added to your favorites.`
          : `"${restaurantName}" removed from your favorites.`,
      );
    } catch (error: any) {
      console.error("Failed to update favorite status:", error);
      Alert.alert(
        "Error",
        error?.response?.data?.message ?? "Could not update favorite status.",
      );
    }
  };

  const filteredRestaurants = restaurants.filter((r) => {
    const matchesSearch =
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.cuisines?.toLowerCase().includes(search.toLowerCase());
    const matchesCuisine =
      selectedCuisine === "All" ||
      r.cuisines?.toLowerCase().includes(selectedCuisine.toLowerCase());
    const matchesCity =
      selectedCity === "All" ||
      r.city?.trim().toLowerCase() === selectedCity.toLowerCase();
    const matchesRating = (r.rating || 0) >= minRating;
    const matchesOpen = !openOnly || isRestaurantOpen(r) === true;
    const matchesDiscount = !discountOnly || hasDiscount(r);
    return (
      matchesSearch &&
      matchesCuisine &&
      matchesCity &&
      matchesRating &&
      matchesOpen &&
      matchesDiscount
    );
  });

  const visibleRestaurants = withDistance(
    popularFirst ? sortByPopular(filteredRestaurants) : filteredRestaurants,
    myLocation,
    activeTab === "Nearby",
  );
  const cities = ["All", ...uniqueNames(restaurants.map((r) => r.city))];

  const activeFilters =
    (selectedCity !== "All" ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (openOnly ? 1 : 0) +
    (popularFirst ? 1 : 0) +
    (discountOnly ? 1 : 0);

  const clearFilters = () => {
    setSelectedCity("All");
    setMinRating(0);
    setOpenOnly(false);
    setPopularFirst(false);
    setDiscountOnly(false);
  };

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#143d7b" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <View className="flex-1  px-2 pt-16">
        <View className="flex-row justify-between  mb-4">
          <Link href={"/home"} asChild>
            <Pressable className=" w-12 h-12 ">
              <Ionicons name="arrow-back" size={24} color="#143d7b" />
            </Pressable>
          </Link>
          <Text className="text-[#143d7b] font-bold text-3xl">
            {discountOnly
              ? "Discounts"
              : popularFirst
                ? "Popular"
                : "Restaurants"}
          </Text>
          <NotificationBell
            color="white"
            size={22}
            containerClassName="h-11 w-11 items-center justify-center rounded-full bg-[#143d7b]"
          />
        </View>

        <View className="mb-3">
          <Searchbar
            value={search}
            onChangeText={setSearch}
            placeholder="Search Restaurants..."
            style={{
              backgroundColor: "#f9fafb",
              borderRadius: 24,
              borderWidth: 1,
              borderColor: "#e5e7eb",
            }}
            elevation={0}
          />
        </View>

        {/* Dynamic Cuisine Filter Pills */}
        <View
          className="mb-2 mt-2 pb-2 rounded-2xl bg-white"
          style={{ boxShadow: "0px 6px 6px -2px rgba(0,0,0,0.25)" }}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8 }}>
            {cuisines.map((cuisine) => {
              const isSelected = selectedCuisine === cuisine;
              return (
                <Pressable
                  key={cuisine}
                  onPress={() => setSelectedCuisine(cuisine)}
                  className={`px-5 py-2 rounded-full border ${
                    isSelected
                      ? "bg-blue-100 border-[#143d7b]"
                      : "bg-white border-blue-300"
                  }`}>
                  <Text
                    className={`font-base ${
                      isSelected ? "text-[#143d7b]" : "text-black"
                    }`}>
                    {cuisine}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View className="flex-row items-center justify-between mb-4">
          <View className="flex-row rounded-full bg-gray-100 p-1 mt-2">
            <Pressable
              onPress={showNearby}
              disabled={locating}
              className={`px-5 py-2 rounded-full ${
                activeTab === "Nearby" ? "bg-[#143d7b]" : "bg-transparent"
              }`}>
              <Text
                className={`font-semibold ${
                  activeTab === "Nearby" ? "text-white" : "text-[#143d7b]"
                }`}>
                {locating ? "Finding you..." : "Nearby"}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setActiveTab("All")}
              className={`px-5 py-2 rounded-full ${
                activeTab === "All" ? "bg-[#143d7b]" : "bg-transparent"
              }`}>
              <Text
                className={`font-semibold ${
                  activeTab === "All" ? "text-white" : "text-black"
                }`}>
                All
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() => setShowFilters(true)}
            accessibilityRole="button"
            className="flex-row items-center gap-1 px-4 py-2 rounded-full border border-[#143d7b] bg-blue-50">
            <Ionicons name="settings-outline" size={18} color="#143d7b" />
            <Text className="font-semibold text-[#143d7b]">
              Filters{activeFilters > 0 ? ` (${activeFilters})` : ""}
            </Text>
          </Pressable>
        </View>

        <FlatList
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          data={visibleRestaurants}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <RestaurantCard
              item={item}
              isFavorite={favoriteIds.includes(item._id)}
              onToggleFavorite={handleToggleFavorite}
            />
          )}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View className="items-center pt-24">
              <Ionicons name="restaurant-outline" size={56} color="#143d7b" />
              <Text className="mt-4 text-lg font-bold text-gray-900">
                No Restaurants Found
              </Text>
              <Text className="mt-1 text-center text-sm text-gray-400">
                {activeTab === "Nearby"
                  ? `Nothing within ${NEARBY_KM} km. Tap All to see every restaurant.`
                  : discountOnly
                    ? "No restaurant has a discount right now."
                    : "Try searching for a different name or category."}
              </Text>
            </View>
          }
        />
      </View>
      <NavigationBar />
      <Modal
        visible={showFilters}
        transparent
        animationType="slide"
        onRequestClose={() => setShowFilters(false)}>
        <View className="flex-1 justify-end bg-black/50">
          <View className="max-h-[80%] rounded-t-3xl bg-white px-5 pb-10 pt-5">
            <View className="mb-2 flex-row items-center justify-between">
              <Text className="text-2xl font-bold text-[#143d7b]">Filters</Text>
              <Pressable
                onPress={() => setShowFilters(false)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Close filters">
                <Ionicons name="close" size={26} color="#143d7b" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text className="mb-2 mt-3 text-base font-bold text-black">
                Sort by
              </Text>
              <View className="flex-row gap-2">
                <FilterChip
                  label="Highest rating"
                  selected={!popularFirst}
                  onPress={() => setPopularFirst(false)}
                />
                <FilterChip
                  label="Most popular"
                  selected={popularFirst}
                  onPress={() => setPopularFirst(true)}
                />
              </View>

              <Text className="mb-2 mt-5 text-base font-bold text-black">
                City
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {cities.map((city) => (
                  <FilterChip
                    key={city}
                    label={city}
                    selected={selectedCity === city}
                    onPress={() => setSelectedCity(city)}
                  />
                ))}
              </View>

              <Text className="mb-2 mt-5 text-base font-bold text-black">
                Rating
              </Text>
              <View className="flex-row flex-wrap gap-2">
                {RATING_OPTIONS.map((value) => (
                  <FilterChip
                    key={value}
                    label={value === 0 ? "Any" : `${value}+ stars`}
                    selected={minRating === value}
                    onPress={() => setMinRating(value)}
                  />
                ))}
              </View>

              <Text className="mb-2 mt-5 text-base font-bold text-black">
                Opening hours
              </Text>
              <View className="flex-row gap-2">
                <FilterChip
                  label="Any time"
                  selected={!openOnly}
                  onPress={() => setOpenOnly(false)}
                />
                <FilterChip
                  label="Open now"
                  selected={openOnly}
                  onPress={() => setOpenOnly(true)}
                />
              </View>
              <Text className="mb-2 mt-5 text-base font-bold text-black">
                Discounts
              </Text>
              <View className="flex-row gap-2">
                <FilterChip
                  label="Any"
                  selected={!discountOnly}
                  onPress={() => setDiscountOnly(false)}
                />
                <FilterChip
                  label="With a discount"
                  selected={discountOnly}
                  onPress={() => setDiscountOnly(true)}
                />
              </View>
            </ScrollView>

            <View className="mt-6 flex-row gap-3">
              <Pressable
                onPress={clearFilters}
                accessibilityRole="button"
                className="flex-1 items-center rounded-full border border-[#143d7b] py-3">
                <Text className="font-semibold text-[#143d7b]">Clear</Text>
              </Pressable>
              <Pressable
                onPress={() => setShowFilters(false)}
                accessibilityRole="button"
                className="flex-1 items-center rounded-full bg-[#143d7b] py-3">
                <Text className="font-semibold text-white">
                  Show {visibleRestaurants.length}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

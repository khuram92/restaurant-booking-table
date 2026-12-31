import {
  fetchFeaturedRestaurants,
  getEveryRestaurant,
} from "@/api/restaurantApi";
import DiscountBadge from "@/components/DiscountBadge";
import NavigationBar from "@/components/navigationBar";
import NotificationBell from "@/components/NotificationBell";
import { NEARBY_KM, withDistance } from "@/utils/distance";
import { pickSurprise } from "@/utils/pickRestaurants";
import { useMyLocation } from "@/utils/useMyLocation";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Link, router, useFocusEffect } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { getPlaceName } from "@/utils/location";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
} from "react";
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  Text,
  View,
} from "react-native";
import { ActivityIndicator, Searchbar } from "react-native-paper";
import { getMe } from "../api/authApi";
import { getFavorites, toggleFavorite } from "../api/favoritesApi";
import { resolveImageUrl } from "../api/restaurantApi";

type Category = {
  label: string;
  icon: ComponentProps<typeof MaterialCommunityIcons>["name"];
  onPress: () => void;
};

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
  distance?: string;
  longitude?: number;
  isFeatured?: boolean;
  openingTime?: string;
  closingTime?: string;
  closedWeekdays?: number[];
  closedDates?: string[];
  discountPercent?: number;
  discountWeekdays?: number[];
  discountUntil?: string;
};

type Profile = { lastName?: string; address?: string; avatar?: string };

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

const FeaturedHorizontalCard = ({ item }: { item: Restaurant }) => {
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
      className="relative w-48 overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-sm">
      <View className="absolute top-0 right-0 z-10 h-20 w-20 overflow-hidden pointer-events-none">
        <View className="absolute top-4 -right-8 w-28 rotate-45 bg-red-400 py-0.5 items-center justify-center shadow-md">
          <Text className="text-[9px] font-black uppercase  text-white">
            FEATURED
          </Text>
        </View>
      </View>

      <View className="h-20 w-full items-center justify-center bg-[#143d7b] overflow-hidden">
        {imageUrl && !imageFailed ? (
          <Image
            source={{ uri: imageUrl }}
            className="h-full w-full"
            resizeMode="cover"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <Text className="text-4xl font-bold text-black">
            {item.name?.trim().charAt(0).toUpperCase() || "?"}
          </Text>
        )}
      </View>
      <View className="p-2.5 flex-row justify-between">
        <View className="flex-1 pr-1">
          <Text numberOfLines={1} className="font-bold text-gray-900 text-base">
            {item.name}
          </Text>
          <Text numberOfLines={1} className="text-xs text-black mt-0.5">
            {item.cuisines || "Various"}
          </Text>
        </View>
        <View className="flex items-center justify-center mt-1">
          <View className="flex-row items-center">
            <Ionicons name="star" size={12} color="#F59E0B" />
            <Text className="text-xs font-semibold text-gray-700 ml-1">
              {(item.rating || 0).toFixed(1)}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
};

export default function Home() {
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"Nearby" | "All">("All");
    const { myLocation, locating, findMe, refreshLocation } = useMyLocation();
  const [placeName, setPlaceName] = useState<string | null>(null);

  // "Gulberg III, Lahore" for where the customer is now
  useEffect(() => {
    if (!myLocation) return;
    let active = true;
    void getPlaceName(myLocation).then((name) => {
      if (active) setPlaceName(name);
    });
    return () => {
      active = false; // ignore a late answer for an old place
    };
  }, [myLocation]);

  const showNearby = async () => {
    if (await findMe()) setActiveTab("Nearby");
  };
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const lastSurprise = useRef<string | null>(null);

  const surpriseMe = () => {
    const pick = pickSurprise(restaurants, myLocation, lastSurprise.current);
    if (!pick) {
      Alert.alert("No restaurants yet", "Pull down to refresh and try again.");
      return;
    }
    lastSurprise.current = pick._id;
    router.push({ pathname: "/bookAtable", params: { id: pick._id } });
  };
  const categories: Category[] = [
    {
      label: "Surprise Me",
      icon: "dice-5",
      onPress: surpriseMe,
    },
    {
      label: "Featured",
      icon: "star",
      onPress: () => router.push("/featured"),
    },
    {
      label: "Discounts",
      icon: "percent-outline",
      onPress: () =>
        router.push({
          pathname: "/listRestaurants",
          params: { show: "discounts" },
        }),
    },
    {
      label: "Popular",
      icon: "fire",
      onPress: () =>
        router.push({
          pathname: "/listRestaurants",
          params: { sort: "popular" },
        }),
    },
  ];

  const [featuredRestaurants, setFeaturedRestaurants] = useState<Restaurant[]>(
    [],
  );
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const getStoredToken = async (): Promise<string | null> => {
    try {
      return await SecureStore.getItemAsync("authToken");
    } catch (error) {
      console.error("Error reading auth token:", error);
      return null;
    }
  };

  const loadProfile = useCallback(async () => {
    try {
      const token = await getStoredToken();
      if (!token) return;

      const data: any = await getMe(token);
      const u = data?.user ?? data;
      setProfile({
        lastName: u?.lastName ?? u?.firstName,
        address: u?.address,
        avatar: u?.avatar,
      });
    } catch (e) {
      console.log("Error loading profile:", e);
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      const token = await getStoredToken();

      const [restaurantsData, featuredData] = await Promise.all([
        getEveryRestaurant(),
        fetchFeaturedRestaurants(),
      ]);

      setRestaurants(restaurantsData);
      setFeaturedRestaurants(featuredData);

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
  }, []);

  useFocusEffect(
    useCallback(() => {
      void loadData();
      void loadProfile();
    }, [loadData, loadProfile]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await loadData();
      await loadProfile();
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

    return matchesSearch;
  });

  const visibleRestaurants = withDistance(
    filteredRestaurants,
    myLocation,
    activeTab === "Nearby",
  );

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-white">
        <ActivityIndicator size="large" color="#143d7b" />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-white">
      <View className="flex-1 px-2 pt-16">
        {/* Header Profile Info */}
        <View className="flex-row items-start">
          <Image
            source={
              profile?.avatar
                ? { uri: profile.avatar }
                : require("../../assets/images/user.png")
            }
            className="w-20 h-20 rounded-full border-2 border-[#143d7b]"
          />

          <View className="flex-1 ml-2">
            <Text className="text-2xl font-bold text-black">
              Hi, {profile?.lastName ?? "there"}
            </Text>

            <View className="flex-row items-center">
                            <Text numberOfLines={3} className="flex-1 text-black text-base">
                {placeName || profile?.address || "Address not provided"}
              </Text>
              <Pressable
                onPress={() => void refreshLocation()}
                disabled={locating}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel="Update my location"
                className="h-9 w-9 items-center justify-center">
                {locating ? (
                  <ActivityIndicator size="small" color="#143d7b" />
                ) : (
                  <MaterialCommunityIcons
                    name="refresh"
                    size={22}
                    color="#143d7b"
                  />
                )}
              </Pressable>
            </View>
          </View>

          <View className="flex-row items-center ml-2">
            <Link href="/favorite" asChild>
              <Pressable className="w-11 h-11 rounded-full items-center justify-center mr-2">
                <Ionicons name="heart" size={20} color="#143d7b" />
              </Pressable>
            </Link>
            <NotificationBell
              color="#143d7b"
              size={22}
              containerClassName="h-11 w-11 items-center justify-center rounded-full"
            />
          </View>
        </View>

        {/* Search Bar */}
        <View
          className="flex-row items-center rounded-full mt-4 mb-4"
          style={{ boxShadow: "0px 6px 6px -2px rgba(0,0,0,0.25)" }}>
          <Searchbar
            value={search}
            onChangeText={setSearch}
            placeholder="Search"
          />
        </View>

        <FlatList
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          data={visibleRestaurants}
          keyExtractor={(item) => item._id}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <>
              {/* Featured Section Header */}
              <View className="flex-row items-center justify-between mt-4">
                <Text className="font-bold text-black text-xl">
                  Featured Restaurant
                </Text>

                <Link href="/featured" asChild>
                  <Pressable className="flex-row items-center">
                    <Text className="mr-1 text-[#143d7b] text-lg">See All</Text>
                    <Ionicons name="arrow-forward" size={20} color="#143d7b" />
                  </Pressable>
                </Link>
              </View>

              {/* Horizontal Scroll of Featured Restaurants (Limited to 3) */}
              <FlatList
                horizontal
                showsHorizontalScrollIndicator={false}
                data={featuredRestaurants.slice(0, 4)}
                keyExtractor={(item) => `featured-home-${item._id}`}
                contentContainerStyle={{ paddingVertical: 12, gap: 12 }}
                renderItem={({ item }) => (
                  <FeaturedHorizontalCard item={item} />
                )}
              />
              {/* Categories */}
              <View className="my-4 flex-row justify-between">
                {categories.map(({ label, icon, onPress }) => (
                  <Pressable
                    key={label}
                    onPress={onPress}
                    className="items-center justify-center rounded-2xl bg-gray-100"
                    style={{ width: "23%", height: 96 }}>
                    <MaterialCommunityIcons
                      name={icon}
                      size={28}
                      color={"#143d7b"}
                    />
                    <Text className="mt-2 text-center text-sm font-semibold text-black">
                      {label}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Nearby Section Header */}
              <View className="flex my-2 mb-4">
                <Text className="font-bold text-black text-xl">Restaurant</Text>
                <View className="flex-row justify-between my-4">
                  <View className="flex-row rounded-full bg-gray-100">
                    <Pressable
                      onPress={showNearby}
                      disabled={locating}
                      className={`px-5 py-2 rounded-full ${
                        activeTab === "Nearby"
                          ? "bg-[#143d7b]"
                          : "bg-transparent"
                      }`}>
                      <Text
                        className={`font-semibold ${
                          activeTab === "Nearby" ? "text-white" : "text-black"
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
                  <Link
                    href={{
                      pathname: "/listRestaurants",
                      params: activeTab === "Nearby" ? { tab: "nearby" } : {},
                    }}
                    asChild>
                    <Pressable className="flex-row items-center">
                      <Text className="mr-1 text-[#143d7b] text-lg">
                        See All
                      </Text>
                      <Ionicons
                        name="arrow-forward"
                        size={20}
                        color="#143d7b"
                      />
                    </Pressable>
                  </Link>
                </View>
              </View>
            </>
          }
          renderItem={({ item }) => (
            <RestaurantCard
              item={item}
              isFavorite={favoriteIds.includes(item._id)}
              onToggleFavorite={handleToggleFavorite}
            />
          )}
          ListEmptyComponent={
            <View className="items-center pt-24">
              <Ionicons name="restaurant-outline" size={56} color="#143d7b" />
              <Text className="mt-4 text-lg font-bold text-gray-900">
                No Restaurants Found
              </Text>
              <Text className="mt-1 text-center text-sm text-gray-900">
                {activeTab === "Nearby"
                  ? `Nothing within ${NEARBY_KM} km. Tap All to see every restaurant.`
                  : "Try searching for a different name or category."}
              </Text>
            </View>
          }
        />
      </View>
      <NavigationBar />
    </View>
  );
}

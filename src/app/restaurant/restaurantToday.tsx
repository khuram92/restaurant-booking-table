import {
  getRestaurantBookings,
  updateBookingStatus,
  type Booking,
} from "@/api/bookingApi";
import { formatPrice } from "@/api/menuApi";
import { getMyRestaurant, type Restaurant } from "@/api/restaurantApi";
import { toDateString } from "@/utils/closedDays";
import {
  getDishTotals,
  getWorkingDay,
  sortByTime,
  type DishTotal,
} from "@/utils/today";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

const POLL_MS = 15000;

const STATUS: Record<string, { label: string; box: string; text: string }> = {
  pending: { label: "Waiting", box: "bg-yellow-100", text: "text-yellow-800" },
  confirmed: { label: "Confirmed", box: "bg-green-100", text: "text-green-800" },
  completed: { label: "Completed", box: "bg-blue-100", text: "text-blue-800" },
};

const errorText = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

const addDays = (day: Date, count: number) =>
  new Date(day.getFullYear(), day.getMonth(), day.getDate() + count);

const Stat = ({ label, value }: { label: string; value: string }) => (
  <View className="flex-1 items-center rounded-2xl bg-blue-50 px-2 py-3">
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit
      className="text-xl font-bold text-[#143d7b]">
      {value}
    </Text>
    <Text className="mt-0.5 text-sm text-gray-700">{label}</Text>
  </View>
);

const DishRow = ({ dish }: { dish: DishTotal }) => (
  <View className="flex-row items-center border-t border-gray-100 py-2.5">
    <Text className="w-12 text-xl font-bold text-[#143d7b]">
      {dish.confirmed}
    </Text>
    <Text className="flex-1 text-base text-black">{dish.name}</Text>
    {dish.pending > 0 && (
      <Text className="ml-2 text-sm text-yellow-800">
        +{dish.pending} waiting
      </Text>
    )}
  </View>
);

const BookingCard = ({
  booking,
  busy,
  onConfirm,
  onReject,
  onComplete,
}: {
  booking: Booking;
  busy: boolean;
  onConfirm: () => void;
  onReject: () => void;
  onComplete: () => void;
}) => {
  const status = STATUS[booking.status] ?? STATUS.pending;
  const customer =
    booking.customer && typeof booking.customer === "object"
      ? booking.customer
      : null;
  const name =
    `${customer?.firstName ?? ""} ${customer?.lastName ?? ""}`.trim() ||
    "Customer";

  const call = () =>
    Linking.openURL(`tel:${customer?.phone}`).catch(() =>
      Alert.alert("Could not call", "No phone app is available."),
    );

  return (
    <View className="mb-3 rounded-2xl border border-gray-200 bg-white p-4">
      <View className="flex-row items-center">
        <Text className="flex-1 text-xl font-bold text-[#143d7b]">
          {booking.time}
        </Text>
        <View className={`rounded-full px-3 py-1 ${status.box}`}>
          <Text className={`text-sm font-bold ${status.text}`}>
            {status.label}
          </Text>
        </View>
      </View>

      <View className="mt-1 flex-row items-center">
        <View className="flex-1">
          <Text className="text-base font-semibold text-black">
            {name}, {booking.guests} {booking.guests === 1 ? "guest" : "guests"}
          </Text>
          <Text className="text-sm text-gray-700">
            {[booking.seatingType, booking.floor].filter(Boolean).join(", ")}
          </Text>
        </View>
        {customer?.phone && (
          <Pressable
            onPress={call}
            accessibilityRole="button"
            accessibilityLabel={`Call ${name}`}
            className="h-11 w-11 items-center justify-center rounded-full bg-blue-50">
            <Ionicons name="call" size={18} color="#143d7b" />
          </Pressable>
        )}
      </View>

      {!!booking.items?.length && (
        <View className="mt-3 rounded-xl bg-gray-50 p-3">
          {booking.items.map((item) => (
            <Text key={item.menuItem} className="text-base text-black">
              <Text className="font-bold">{item.quantity} x</Text> {item.name}
            </Text>
          ))}
          <Text className="mt-1 font-bold text-[#143d7b]">
            {formatPrice(booking.foodTotal ?? 0)}
          </Text>
        </View>
      )}

      {!!booking.request && (
        <Text className="mt-2 text-sm text-black">
          <Text className="font-bold">Request:</Text> {booking.request}
        </Text>
      )}

      {busy ? (
        <ActivityIndicator className="mt-3" color="#143d7b" />
      ) : booking.status === "pending" ? (
        <View className="mt-3 flex-row gap-3">
          <Pressable
            onPress={onReject}
            accessibilityRole="button"
            className="flex-1 items-center rounded-full border border-red-600 py-3">
            <Text className="font-semibold text-red-700">Reject</Text>
          </Pressable>
          <Pressable
            onPress={onConfirm}
            accessibilityRole="button"
            className="flex-1 items-center rounded-full bg-[#143d7b] py-3">
            <Text className="font-semibold text-white">Confirm</Text>
          </Pressable>
        </View>
      ) : booking.status === "confirmed" ? (
        <Pressable
          onPress={onComplete}
          accessibilityRole="button"
          className="mt-3 items-center rounded-full border border-[#143d7b] py-3">
          <Text className="font-semibold text-[#143d7b]">Mark completed</Text>
        </Pressable>
      ) : null}
    </View>
  );
};

export default function RestaurantToday() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [offset, setOffset] = useState(0); // 0 = today, 1 = tomorrow
  const [loaded, setLoaded] = useState<{
    day: string;
    bookings: Booking[];
  } | null>(null);
  const [error, setError] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const mine = await getMyRestaurant();
      if (!mine) throw new Error("Create your restaurant first.");
      const day = toDateString(addDays(getWorkingDay(mine), offset));
      const bookings = await getRestaurantBookings(undefined, day);
      setRestaurant(mine);
      setLoaded({ day, bookings });
      setError("");
    } catch (e) {
      setError(errorText(e));
    }
  }, [offset]);

  // Load when the screen opens, then check for changes while it stays open
  useFocusEffect(
    useCallback(() => {
      void load();
      const interval = setInterval(() => void load(), POLL_MS);
      return () => clearInterval(interval);
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const changeStatus = async (
    booking: Booking,
    status: "confirmed" | "rejected" | "completed",
  ) => {
    try {
      setBusyId(booking._id);
      await updateBookingStatus(booking._id, status);
      setLoaded(
        (current) =>
          current && {
            ...current,
            bookings: current.bookings.map((b) =>
              b._id === booking._id ? { ...b, status } : b,
            ),
          },
      );
    } catch (e) {
      Alert.alert("Could not update the booking", errorText(e));
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = (booking: Booking) =>
    Alert.alert("Reject this booking?", "The customer will be told.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Reject",
        style: "destructive",
        onPress: () => void changeStatus(booking, "rejected"),
      },
    ]);

  const day = addDays(getWorkingDay(restaurant ?? {}), offset);
  const ready = restaurant && loaded?.day === toDateString(day);

  // Rejected and cancelled bookings aren't coming
  const bookings = ready
    ? sortByTime(
        loaded.bookings.filter(
          (b) => b.status !== "rejected" && b.status !== "cancelled",
        ),
        restaurant,
      )
    : [];
  const dishes = getDishTotals(bookings);
  const guests = bookings.reduce((sum, b) => sum + b.guests, 0);
  const food = bookings.reduce((sum, b) => sum + (b.foodTotal ?? 0), 0);

  const title =
    offset === 0
      ? "Today"
      : offset === 1
        ? "Tomorrow"
        : offset === -1
          ? "Yesterday"
          : day.toLocaleDateString("en-US", { weekday: "long" });

  return (
    <View className="flex-1 bg-white px-4 pt-14">
      <View className="mb-3 flex-row items-center">
        <Pressable
          onPress={() => setOffset((o) => o - 1)}
          accessibilityRole="button"
          accessibilityLabel="Previous day"
          className="h-11 w-11 items-center justify-center rounded-full bg-blue-50">
          <Ionicons name="chevron-back" size={22} color="#143d7b" />
        </Pressable>
        <Pressable
          onPress={() => setOffset(0)}
          accessibilityRole="button"
          accessibilityLabel="Go to today"
          className="flex-1 items-center">
          <Text className="text-2xl font-bold text-[#143d7b]">{title}</Text>
          <Text className="text-sm text-gray-700">
            {day.toLocaleDateString("en-US", {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setOffset((o) => o + 1)}
          accessibilityRole="button"
          accessibilityLabel="Next day"
          className="h-11 w-11 items-center justify-center rounded-full bg-blue-50">
          <Ionicons name="chevron-forward" size={22} color="#143d7b" />
        </Pressable>
      </View>

      {ready ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }>
          {!!error && (
            <Text className="mb-3 rounded-lg bg-red-50 p-3 text-red-800">
              Could not update: {error}
            </Text>
          )}

          <View className="mb-4 flex-row gap-3">
            <Stat label="Bookings" value={String(bookings.length)} />
            <Stat label="Guests" value={String(guests)} />
            <Stat label="Food" value={formatPrice(food)} />
          </View>

          {dishes.length > 0 && (
            <View className="mb-5 rounded-2xl border border-gray-200 p-4">
              <Text className="mb-2 text-lg font-bold text-black">
                To prepare
              </Text>
              {dishes.map((dish) => (
                <DishRow key={dish.id} dish={dish} />
              ))}
            </View>
          )}

          {bookings.length > 0 ? (
            <>
              <Text className="mb-2 text-lg font-bold text-black">
                Bookings
              </Text>
              {bookings.map((booking) => (
                <BookingCard
                  key={booking._id}
                  booking={booking}
                  busy={busyId === booking._id}
                  onConfirm={() => void changeStatus(booking, "confirmed")}
                  onReject={() => confirmReject(booking)}
                  onComplete={() => void changeStatus(booking, "completed")}
                />
              ))}
            </>
          ) : (
            <View className="items-center pt-20">
              <Ionicons name="calendar-outline" size={56} color="#9ca3af" />
              <Text className="mt-4 text-lg font-bold text-gray-900">
                No bookings for this day
              </Text>
            </View>
          )}
        </ScrollView>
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
    </View>
  );
}
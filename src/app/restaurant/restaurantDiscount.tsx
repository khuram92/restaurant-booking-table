import {
  getMyRestaurant,
  updateRestaurant,
  type Restaurant,
} from "@/api/restaurantApi";
import { toDateString } from "@/utils/closedDays";
import { describeDiscount, formatDay, hasDiscount } from "@/utils/discount";
import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

const MAX_PERCENT = 90; // same limit as the server
const QUICK_PERCENTS = [10, 15, 20, 25, 30, 50];

// 0 = Sunday, the same numbers JavaScript dates use
const WEEKDAYS = [
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
  { day: 0, label: "Sun" },
];

const Chip = ({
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
    className={`mb-2 mr-2 min-h-[44px] justify-center rounded-full border px-4 ${
      selected ? "border-[#143d7b] bg-[#143d7b]" : "border-gray-300 bg-white"
    }`}>
    <Text className={selected ? "font-bold text-white" : "text-black"}>
      {label}
    </Text>
  </Pressable>
);

const goBack = () => {
  if (router.canGoBack()) router.back();
  else router.replace("/restaurant/restaurantProfile");
};

export default function RestaurantDiscount() {
  const [restaurant, setRestaurant] = useState<Restaurant | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const [percent, setPercent] = useState("");
  const [weekdays, setWeekdays] = useState<number[]>([]); // empty = every day
  const [until, setUntil] = useState(""); // empty = no end date

  const load = useCallback(async () => {
    try {
      setError("");
      const mine = await getMyRestaurant();
      if (!mine) throw new Error("Create your restaurant first.");

      // A discount that has ended starts again from empty
      if (hasDiscount(mine)) {
        setPercent(String(mine.discountPercent));
        setWeekdays(mine.discountWeekdays ?? []);
        setUntil(mine.discountUntil ?? "");
      }
      setRestaurant(mine);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const toggleDay = (day: number) =>
    setWeekdays((current) => {
      const next = current.includes(day)
        ? current.filter((d) => d !== day)
        : [...current, day];
      return next.length === 7 ? [] : next; // all seven = every day
    });

  const save = async (discountPercent: number) => {
    if (!restaurant) return;
    const removing = discountPercent === 0;
    try {
      setSaving(true);
      await updateRestaurant(restaurant._id, {
        discountPercent,
        discountWeekdays: removing ? [] : weekdays,
        discountUntil: removing ? "" : until,
      });
      Alert.alert(
        removing ? "Discount removed" : "Discount saved",
        removing
          ? "New bookings pay the normal menu prices."
          : "Customers can see it now.",
        [{ text: "OK", onPress: goBack }],
      );
    } catch (e) {
      Alert.alert(
        "Could not save",
        e instanceof Error ? e.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    const value = Number(percent);
    if (!Number.isInteger(value) || value < 1 || value > MAX_PERCENT) {
      Alert.alert(
        "Check the discount",
        `Enter a whole number from 1 to ${MAX_PERCENT}.`,
      );
      return;
    }
    void save(value);
  };

  const confirmRemove = () =>
    Alert.alert(
      "Remove the discount?",
      "Bookings you already have keep their price.",
      [
        { text: "Keep", style: "cancel" },
        { text: "Remove", style: "destructive", onPress: () => void save(0) },
      ],
    );

  const preview = describeDiscount({
    discountPercent: Number(percent) || 0,
    discountWeekdays: weekdays,
    discountUntil: until,
  });

  return (
    <View className="flex-1 bg-white px-4 pt-14">
      <View className="mb-4 flex-row items-center">
        <Pressable
          onPress={goBack}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="h-11 w-11 justify-center">
          <Ionicons name="arrow-back" size={24} color="#143d7b" />
        </Pressable>
        <Text className="text-2xl font-bold text-[#143d7b]">Food discount</Text>
      </View>

      {!restaurant ? (
        <View className="flex-1 items-center justify-center px-6">
          {error ? (
            <>
              <Text className="text-center text-base text-gray-700">
                {error}
              </Text>
              <Pressable
                onPress={() => void load()}
                accessibilityRole="button"
                className="mt-4 rounded-full bg-[#143d7b] px-6 py-3">
                <Text className="font-semibold text-white">Retry</Text>
              </Pressable>
            </>
          ) : (
            <ActivityIndicator size="large" color="#143d7b" />
          )}
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 32 }}>
          <Text className="mb-2 text-base font-bold text-black">
            How much off?
          </Text>
          <View className="flex-row flex-wrap">
            {QUICK_PERCENTS.map((value) => (
              <Chip
                key={value}
                label={`${value}%`}
                selected={percent === String(value)}
                onPress={() => setPercent(String(value))}
              />
            ))}
          </View>
          <View className="mt-1 flex-row items-center">
            <TextInput
              value={percent}
              onChangeText={(text) => setPercent(text.replace(/\D/g, ""))}
              keyboardType="number-pad"
              maxLength={2}
              placeholder="Other"
              placeholderTextColor="#6b7280"
              accessibilityLabel="Discount percent"
              className="w-24 rounded-lg border border-gray-300 px-3 py-3 text-base text-black"
            />
            <Text className="ml-2 text-base text-black">% off all food</Text>
          </View>

          <Text className="mb-2 mt-6 text-base font-bold text-black">
            Which days?
          </Text>
          <View className="flex-row flex-wrap">
            <Chip
              label="Every day"
              selected={weekdays.length === 0}
              onPress={() => setWeekdays([])}
            />
            {WEEKDAYS.map(({ day, label }) => (
              <Chip
                key={day}
                label={label}
                selected={weekdays.includes(day)}
                onPress={() => toggleDay(day)}
              />
            ))}
          </View>

          <Text className="mb-2 mt-4 text-base font-bold text-black">
            Last day
          </Text>
          <View className="flex-row flex-wrap">
            <Chip
              label="No end date"
              selected={!until}
              onPress={() => setUntil("")}
            />
            <Chip
              label={until ? formatDay(until) : "Choose a date"}
              selected={!!until}
              onPress={() => setShowPicker(true)}
            />
          </View>
          {showPicker && (
            <DateTimePicker
              value={until ? new Date(`${until}T00:00:00`) : new Date()}
              mode="date"
              minimumDate={new Date()}
              onValueChange={(_event, picked) => {
                setShowPicker(Platform.OS === "ios");
                setUntil(toDateString(picked));
              }}
              onDismiss={() => setShowPicker(false)}
            />
          )}

          {preview && (
            <View className="mt-4 rounded-xl bg-blue-50 p-4">
              <Text className="text-sm text-gray-700">Customers will see</Text>
              <Text className="mt-1 text-base font-bold text-[#143d7b]">
                {preview}
              </Text>
            </View>
          )}
          <Text className="mt-3 text-sm text-gray-700">
            The discount depends on the day of the visit, and applies to food
            ordered in the app. Bookings you already have keep their price.
          </Text>

          <Pressable
            onPress={handleSave}
            disabled={saving}
            accessibilityRole="button"
            className="mt-6 items-center rounded-full bg-[#143d7b] py-4">
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-base font-bold text-white">
                Save discount
              </Text>
            )}
          </Pressable>
          {hasDiscount(restaurant) && (
            <Pressable
              onPress={confirmRemove}
              disabled={saving}
              accessibilityRole="button"
              className="mt-3 items-center rounded-full border border-red-600 py-4">
              <Text className="text-base font-bold text-red-700">
                Remove discount
              </Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </View>
  );
}

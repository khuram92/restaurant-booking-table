import { Ionicons } from "@expo/vector-icons";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";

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

const toDateString = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate(),
  ).padStart(2, "0")}`;

const formatDate = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

type Props = {
  weekdays: number[];
  dates: string[]; // "YYYY-MM-DD"
  onChangeWeekdays: (weekdays: number[]) => void;
  onChangeDates: (dates: string[]) => void;
};

export default function ClosedDays({
  weekdays,
  dates,
  onChangeWeekdays,
  onChangeDates,
}: Props) {
  const [showPicker, setShowPicker] = useState(false);

  // Old holidays don't matter any more
  const today = toDateString(new Date());
  const upcoming = dates.filter((date) => date >= today).sort();

  const toggleWeekday = (day: number) =>
    onChangeWeekdays(
      weekdays.includes(day)
        ? weekdays.filter((d) => d !== day)
        : [...weekdays, day],
    );

  const addDate = (picked: Date) => {
    const value = toDateString(picked);
    if (!upcoming.includes(value)) onChangeDates([...upcoming, value]);
  };

  return (
    <View className="mb-4">
      <Text className="mb-1 text-sm font-semibold text-gray-900">
        Closed every week on
      </Text>
      <View className="mb-4 flex-row flex-wrap">
        {WEEKDAYS.map(({ day, label }) => {
          const closed = weekdays.includes(day);
          return (
            <Pressable
              key={day}
              onPress={() => toggleWeekday(day)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: closed }}
              accessibilityLabel={`Closed on ${label}`}
              className={`mb-2 mr-2 min-h-[44px] justify-center rounded-full border px-4 ${
                closed ? "border-red-600 bg-red-600" : "border-gray-300 bg-white"
              }`}>
              <Text className={closed ? "font-bold text-white" : "text-black"}>
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text className="mb-1 text-sm font-semibold text-gray-900">
        Holidays and other closed dates
      </Text>
      {upcoming.map((date) => (
        <View
          key={date}
          className="mb-2 flex-row items-center rounded-lg bg-red-50 pl-3">
          <Text className="flex-1 text-red-800">{formatDate(date)}</Text>
          <Pressable
            onPress={() => onChangeDates(upcoming.filter((d) => d !== date))}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${formatDate(date)}`}
            className="h-11 w-11 items-center justify-center">
            <Ionicons name="close-circle" size={20} color="#991b1b" />
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={() => setShowPicker(true)}
        accessibilityRole="button"
        className="flex-row items-center justify-center rounded-lg border border-[#143d7b] bg-blue-50 py-3">
        <Ionicons name="calendar-outline" size={18} color="#143d7b" />
        <Text className="ml-2 font-semibold text-[#143d7b]">
          Add a closed date
        </Text>
      </Pressable>

      {showPicker && (
        <DateTimePicker
          value={new Date()}
          mode="date"
          minimumDate={new Date()}
          onValueChange={(_event, picked) => {
            setShowPicker(Platform.OS === "ios");
            addDate(picked);
          }}
          onDismiss={() => setShowPicker(false)}
        />
      )}
      {showPicker && Platform.OS === "ios" && (
        <Pressable
          onPress={() => setShowPicker(false)}
          className="mt-1 self-end p-2">
          <Text className="font-semibold text-[#143d7b]">Done</Text>
        </Pressable>
      )}

      <Text className="mt-2 text-xs text-gray-600">
        Customers can't make new bookings on these days. Bookings you already
        have are not cancelled.
      </Text>
    </View>
  );
}
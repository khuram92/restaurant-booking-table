import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import type { Route, RouteStep, TravelMode } from "../api/directionsApi";
import type { Coordinates } from "../utils/location";

type IconName = ComponentProps<typeof MaterialCommunityIcons>["name"];

// The numbers openrouteservice uses for each kind of turn
const STEP_ICONS: Record<number, IconName> = {
  0: "arrow-left-top",
  1: "arrow-right-top",
  2: "arrow-left-top",
  3: "arrow-right-top",
  4: "arrow-top-left",
  5: "arrow-top-right",
  7: "rotate-right",
  8: "rotate-right",
  9: "arrow-u-down-left",
  10: "flag-checkered",
  12: "arrow-top-left",
  13: "arrow-top-right",
};

const formatTime = (seconds: number) => {
  const minutes = Math.max(1, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${minutes % 60} min`;
};

const formatDistance = (meters: number) => {
  const rounded = Math.max(10, Math.round(meters / 10) * 10);
  if (rounded < 1000) return `${rounded} m`;
  const km = meters / 1000;
  return km < 10 ? `${km.toFixed(1)} km` : `${Math.round(km)} km`;
};

const ModeButton = ({
  icon,
  label,
  selected,
  onPress,
}: {
  icon: "car" | "walk";
  label: string;
  selected: boolean;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityState={{ selected }}
    className={`min-h-[44px] flex-1 flex-row items-center justify-center rounded-full ${
      selected ? "bg-[#143d7b]" : "bg-gray-100"
    }`}>
    <Ionicons name={icon} size={18} color={selected ? "white" : "#143d7b"} />
    <Text
      className={`ml-2 font-semibold ${selected ? "text-white" : "text-[#143d7b]"}`}>
      {label}
    </Text>
  </Pressable>
);

const StepRow = ({
  step,
  onPress,
}: {
  step: RouteStep;
  onPress: () => void;
}) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    className="flex-row items-center border-t border-gray-100 py-3">
    <MaterialCommunityIcons
      name={STEP_ICONS[step.type] ?? "arrow-up"}
      size={24}
      color="#143d7b"
    />
    <Text className="mx-3 flex-1 text-base text-black">{step.text}</Text>
    {step.distance > 0 && (
      <Text className="text-sm text-gray-700">
        {formatDistance(step.distance)}
      </Text>
    )}
  </Pressable>
);

type Props = {
  to: Coordinates;
  mode: TravelMode;
  route: Route | null; // null = still loading
  error: string;
  onChangeMode: (mode: TravelMode) => void;
  onRetry: () => void;
  onPickStep: (step: RouteStep) => void;
};

/** Time, distance and turns of a route, shown below the map. */
export default function RoutePanel({
  to,
  mode,
  route,
  error,
  onChangeMode,
  onRetry,
  onPickStep,
}: Props) {
  const [showSteps, setShowSteps] = useState(false);

  const openGoogleMaps = () =>
    Linking.openURL(
      `https://www.google.com/maps/dir/?api=1&destination=${to.latitude},${to.longitude}` +
        `&travelmode=${mode === "car" ? "driving" : "walking"}`,
    ).catch(() =>
      Alert.alert("Could not open Google Maps", "Please try again."),
    );

  return (
    <View className="border-t border-gray-200 px-4 pb-8 pt-3">
      <View className="flex-row gap-3">
        <ModeButton
          icon="car"
          label="Drive"
          selected={mode === "car"}
          onPress={() => onChangeMode("car")}
        />
        <ModeButton
          icon="walk"
          label="Walk"
          selected={mode === "walk"}
          onPress={() => onChangeMode("walk")}
        />
      </View>

      {error ? (
        <View className="mt-3 flex-row items-center rounded-xl bg-red-50 p-3">
          <Text className="flex-1 text-red-800">{error}</Text>
          <Pressable
            onPress={onRetry}
            hitSlop={8}
            accessibilityRole="button"
            className="ml-3">
            <Text className="font-bold text-[#143d7b]">Retry</Text>
          </Pressable>
        </View>
      ) : route ? (
        <>
          <View className="mt-3 flex-row items-center">
            <View className="flex-1">
              <Text className="text-2xl font-bold text-black">
                {formatTime(route.duration)}
              </Text>
              <Text className="text-sm text-gray-700">
                {formatDistance(route.distance)}
                {mode === "car" ? ", without traffic" : ""}
              </Text>
            </View>
            <Pressable
              onPress={() => setShowSteps((shown) => !shown)}
              accessibilityRole="button"
              accessibilityState={{ expanded: showSteps }}
              className="min-h-[44px] flex-row items-center rounded-full border border-[#143d7b] px-4">
              <Text className="mr-1 font-semibold text-[#143d7b]">
                {showSteps ? "Hide steps" : "Show steps"}
              </Text>
              <Ionicons
                name={showSteps ? "chevron-down" : "chevron-up"}
                size={16}
                color="#143d7b"
              />
            </Pressable>
          </View>

          {showSteps && (
            <ScrollView className="mt-3" style={{ maxHeight: 240 }}>
              {route.steps.map((step, index) => (
                <StepRow
                  key={index}
                  step={step}
                  onPress={() => onPickStep(step)}
                />
              ))}
            </ScrollView>
          )}
          <Text className="mt-2 text-xs text-gray-600">
            © openrouteservice by HeiGIT | Data from OpenStreetMap
          </Text>
        </>
      ) : (
        <View className="mt-3 flex-row items-center">
          <ActivityIndicator color="#143d7b" />
          <Text className="ml-3 text-gray-700">Finding the way...</Text>
        </View>
      )}

      <Pressable
        onPress={openGoogleMaps}
        accessibilityRole="button"
        className="mt-3 flex-row items-center justify-center py-2">
        <Ionicons name="open-outline" size={16} color="#143d7b" />
        <Text className="ml-2 font-semibold text-[#143d7b]">
          Open in Google Maps
        </Text>
      </Pressable>
    </View>
  );
}

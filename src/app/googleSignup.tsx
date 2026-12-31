import { googleSignup } from "@/api/authApi";
import { toDateString } from "@/utils/closedDays";
import { getNewGoogleUser, setNewGoogleUser } from "@/utils/googleLogin";
import { startSession } from "@/utils/session";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Picker } from "@react-native-picker/picker";
import { LinearGradient } from "expo-linear-gradient";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

type Role = "customer" | "restaurant" | "admin";

const INPUT = "mb-4 rounded-lg border border-gray-500 px-4 py-3 text-black";
const LABEL = "mb-1 text-sm font-semibold text-gray-600";

/** A new person logged in with Google: ask only for what Google doesn't know. */
export default function GoogleSignup() {
  const [google] = useState(getNewGoogleUser);
  const [firstName, setFirstName] = useState(google?.firstName ?? "");
  const [lastName, setLastName] = useState(google?.lastName ?? "");
  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState<Date | null>(null);
  const [role, setRole] = useState<Role>("customer");
  const [showPicker, setShowPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Opened without coming from Google
  if (!google) return <Redirect href="/" />;

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim() || !phone.trim() || !dob) {
      setError("Please fill in every field.");
      return;
    }
    try {
      setSaving(true);
      setError("");
      const data = await googleSignup({
        idToken: google.idToken,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        dob: toDateString(dob),
        role,
      });
      setNewGoogleUser(null);
      await startSession(data, true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  };

  const cancel = () => {
    setNewGoogleUser(null);
    router.replace("/");
  };

  return (
    <LinearGradient
      colors={["#2F6FED", "#1FD1D1"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={{ flex: 1 }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 32, paddingTop: 64 }}>
          <View className="rounded-2xl bg-white p-6">
            <Text className="text-3xl font-bold text-black">Almost done</Text>
            <Text className="mb-6 mt-2 text-base text-gray-700">
              {google.email}
            </Text>

            <Text className={LABEL}>First name</Text>
            <TextInput
              value={firstName}
              onChangeText={setFirstName}
              maxLength={50}
              className={INPUT}
            />

            <Text className={LABEL}>Last name</Text>
            <TextInput
              value={lastName}
              onChangeText={setLastName}
              maxLength={50}
              className={INPUT}
            />

            <Text className={LABEL}>Phone number</Text>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="0300 1234567"
              placeholderTextColor="#6b7280"
              keyboardType="phone-pad"
              className={INPUT}
            />

            <Text className={LABEL}>Date of birth</Text>
            <Pressable
              onPress={() => setShowPicker(true)}
              accessibilityRole="button"
              className="mb-4 rounded-lg border border-gray-500 px-4 py-3">
              <Text className={dob ? "text-black" : "text-gray-500"}>
                {dob
                  ? dob.toLocaleDateString("en-GB")
                  : "Choose your date of birth"}
              </Text>
            </Pressable>
            {showPicker && (
              <DateTimePicker
                value={dob ?? new Date(2000, 0, 1)}
                mode="date"
                display={Platform.OS === "ios" ? "spinner" : "default"}
                maximumDate={new Date()}
                onValueChange={(_event, picked) => {
                  setShowPicker(Platform.OS === "ios");
                  setDob(picked);
                }}
                onDismiss={() => setShowPicker(false)}
              />
            )}

            <Text className={LABEL}>Register as</Text>
            <View className="mb-4 overflow-hidden rounded-lg border border-gray-500">
              <Picker
                selectedValue={role}
                onValueChange={(value) => setRole(value as Role)}>
                <Picker.Item label="Customer" value="customer" />
                <Picker.Item label="Restaurant" value="restaurant" />
                <Picker.Item label="Admin" value="admin" />
              </Picker>
            </View>

            {!!error && <Text className="mb-3 text-red-700">{error}</Text>}

            <Pressable
              onPress={handleSave}
              disabled={saving}
              accessibilityRole="button"
              className="items-center rounded-lg bg-blue-600 py-3">
              {saving ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text className="font-semibold text-white">Create account</Text>
              )}
            </Pressable>
            <Pressable
              onPress={cancel}
              disabled={saving}
              accessibilityRole="button"
              className="mt-2 items-center py-3">
              <Text className="font-semibold text-blue-600">Cancel</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}
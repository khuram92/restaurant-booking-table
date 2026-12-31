import { getMe, googleLogin, loginUser } from "@/api/authApi";
import { getMyRestaurant } from "@/api/restaurantApi";
import { getGoogleToken, setNewGoogleUser } from "@/utils/googleLogin";
import { startSession } from "@/utils/session";
import { FontAwesome, Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router, useLocalSearchParams } from "expo-router";
import * as SecureStore from "expo-secure-store";
import { useEffect, useState } from "react";
import { Image, Pressable, Text, TextInput, View } from "react-native";

export default function App() {
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { email: signupEmail, password: signupPassword } =
    useLocalSearchParams();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [pendingGoogle, setPendingGoogle] = useState<{
    idToken: string;
    email: string;
  } | null>(null);
  const [email, setEmail] = useState(
    typeof signupEmail === "string" ? signupEmail : "",
  );

  const [password, setPassword] = useState(
    typeof signupPassword === "string" ? signupPassword : "",
  );
  useEffect(() => {
    const checkRememberedLogin = async () => {
      try {
        const token = await SecureStore.getItemAsync("authToken");
        const rememberPreference = await SecureStore.getItemAsync(
          "rememberMePreference",
        );
        const userRole = await SecureStore.getItemAsync("userRole");

        if (token && rememberPreference === "true") {
          const expired = await getMe(token).then(
            () => false,
            (err) =>
              err instanceof Error && err.message.startsWith("Not authorized"),
          );
          if (expired) {
            await SecureStore.deleteItemAsync("authToken");
            await SecureStore.deleteItemAsync("rememberMePreference");
            await SecureStore.deleteItemAsync("userRole");
            setError("Your login has expired. Please log in again.");
            return;
          }
          if (userRole === "admin" || userRole === "Admin") {
            router.replace("/admin/adminDashboard");
          } else if (userRole === "restaurant" || userRole === "Restaurant") {
            const restaurant = await getMyRestaurant();
            router.replace(
              restaurant
                ? "/restaurant/restaurantDashboard"
                : "/restaurant/createRestaurant",
            );
          } else {
            router.replace("/home");
          }
        } else {
          await SecureStore.deleteItemAsync("authToken");
          await SecureStore.deleteItemAsync("rememberMePreference");
          await SecureStore.deleteItemAsync("userRole");
        }
      } catch (err) {
        console.error("Error checking auto-login status:", err);
      }
    };

    checkRememberedLogin();
  }, []);

  const handleLogin = async () => {
    setError("");

    try {
      setLoading(true);

      // Connect Google too, if they just tried it with this email
      const connecting =
        pendingGoogle?.email === email.trim().toLowerCase()
          ? pendingGoogle
          : null;
      const data = connecting
        ? await googleLogin({ idToken: connecting.idToken, password })
        : await loginUser({ email: email.trim(), password });

      await startSession(data as { token: string }, rememberMe);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError("");
    setPendingGoogle(null);

    try {
      setLoading(true);
      const idToken = await getGoogleToken();
      if (!idToken) return; // closed the account list

      const result = await googleLogin({ idToken });
      if (result.status === "loggedIn") {
        await startSession(result, rememberMe);
      } else if (result.status === "needsPassword") {
        setPendingGoogle({ idToken, email: result.email });
        setEmail(result.email);
        setPassword("");
      } else {
        setNewGoogleUser({
          idToken,
          email: result.email,
          firstName: result.firstName,
          lastName: result.lastName,
        });
        router.push("/googleSignup");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google login failed");
    } finally {
      setLoading(false);
    }
  };
  return (
    <LinearGradient
      colors={["#2F6FED", "#1FD1D1"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 0, y: 1 }}
      style={{ flex: 1 }}>
      <View className="flex px-8 pt-16">
        <View className="flex-row justify-center items-center mb-10">
          <Image
            source={require("../../assets/images/logo.png")}
            className="w-8 h-8 mr-2"
          />
          <Text className="text-lg font-semibold text-white">
            Booking Tables
          </Text>
        </View>

        <View className="justify-center bg-white rounded-2xl p-6">
          <View className="items-center mt-2 mb-6">
            <Text className="text-4xl font-bold mb-5 text-black">Login</Text>
            <View className="flex-row items-center justify-center">
              <Text className="text-gray-400">Don't have an account? </Text>
              <Link href="/singup" asChild>
                <Pressable>
                  <Text className="text-blue-400 font-medium">Sign Up</Text>
                </Pressable>
              </Link>
            </View>
          </View>
          <Text className="text-sm font-semibold mb-1 text-gray-400">
            Email
          </Text>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            placeholderTextColor="#9ca3af"
            keyboardType="email-address"
            autoCapitalize="none"
            className="border border-gray-500 rounded-lg px-4 py-3 mb-4 text-black"
          />
          <Text className="text-sm font-semibold mb-1 text-gray-400">
            Password
          </Text>
          <View className="flex-row items-center border border-gray-500 rounded-lg px-4 mb-4">
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="********"
              placeholderTextColor="#9ca3af"
              secureTextEntry={!showPassword}
              className="flex-1 py-3 text-black"
            />
            <Pressable
              onPress={() => setShowPassword(!showPassword)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={
                showPassword ? "Hide password" : "Show password"
              }>
              <Ionicons
                name={showPassword ? "eye-off" : "eye"}
                size={20}
                color="#9ca3af"
              />
            </Pressable>
          </View>
          {pendingGoogle && (
            <Text className="mb-2 rounded-lg bg-blue-50 p-3 text-blue-900">
              You already have an account with this email. Enter its password
              once and tap Log In to connect Google.
            </Text>
          )}
          {error ? <Text className=" text-red-600">{error}</Text> : null}
          <View className="flex-row justify-between ">
            <Pressable
              onPress={() => setRememberMe(!rememberMe)}
              className="flex-row mt-2">
              <Ionicons
                name={rememberMe ? "checkbox" : "square-outline"}
                size={20}
                color={rememberMe ? "blue" : "gray"}
              />
              <Text className="ml-2 text-gray-400">Remember me</Text>
            </Pressable>
            <Link href="/forgotpassword" asChild>
              <Pressable className="self-end mt-2 mb-6">
                <Text className="text-blue-400 text-base">
                  Forgot Password?
                </Text>
              </Pressable>
            </Link>
          </View>

          <Pressable
            onPress={handleLogin}
            disabled={loading}
            className="bg-blue-600 py-3 rounded-lg items-center mb-6">
            <Text className="text-white font-semibold">
              {loading ? "Logging in..." : "Log In"}
            </Text>
          </Pressable>
          <View className="flex-row items-center mb-6">
            <View className="flex-1 h-px bg-gray-600" />
            <Text className="mx-3 text-gray-400 text-sm">Or</Text>
            <View className="flex-1 h-px bg-gray-600" />
          </View>
          <Pressable
            onPress={handleGoogle}
            disabled={loading}
            accessibilityRole="button"
            className="border border-gray-500 rounded-lg py-3 items-center mb-3 flex-row justify-center">
            <FontAwesome name="google" size={20} color="#4B4B4B" />
            <Text className="font-bold ml-4 text-black">
              Continue with Google
            </Text>
          </Pressable>
        </View>
      </View>
    </LinearGradient>
  );
}

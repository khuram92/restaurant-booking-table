import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  Text,
  TextInput,
  View,
} from "react-native";
import { getMyRestaurant } from "../../api/restaurantApi";
import {
  getRestaurantReviews,
  MAX_REVIEW_LENGTH,
  replyToReview,
  type PublicReview,
  type ReviewSummary,
} from "../../api/reviewApi";

const STAR_LEVELS = [5, 4, 3, 2, 1] as const;

const formatDate = (value?: string) => {
  const date = value ? new Date(value) : null;
  return date && !Number.isNaN(date.getTime())
    ? date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "";
};

const Stars = ({ rating, size = 16 }: { rating: number; size?: number }) => (
  <View className="flex-row">
    {[1, 2, 3, 4, 5].map((star) => (
      <Ionicons
        key={star}
        name={star <= Math.round(rating) ? "star" : "star-outline"}
        size={size}
        color="#143d7b"
      />
    ))}
  </View>
);

const SummaryCard = ({ summary }: { summary: ReviewSummary }) => (
  <View className="mb-4 flex-row items-center rounded-2xl bg-blue-50 p-4">
    <View className="mr-4 items-center">
      <Text className="text-4xl font-bold text-[#143d7b]">
        {summary.average.toFixed(1)}
      </Text>
      <Stars rating={summary.average} size={14} />
      <Text className="mt-1 text-xs text-gray-600">
        {summary.count} {summary.count === 1 ? "review" : "reviews"}
      </Text>
    </View>

    <View className="flex-1">
      {STAR_LEVELS.map((level) => {
        const count = summary.distribution[level] ?? 0;
        const percent = summary.count ? (count / summary.count) * 100 : 0;
        return (
          <View key={level} className="my-0.5 flex-row items-center">
            <Text className="w-4 text-xs text-gray-700">{level}</Text>
            <View className="mx-2 h-2 flex-1 overflow-hidden rounded-full bg-white">
              <View
                className="h-2 rounded-full bg-[#143d7b]"
                style={{ width: `${percent}%` }}
              />
            </View>
            <Text className="w-8 text-right text-xs text-gray-700">
              {count}
            </Text>
          </View>
        );
      })}
    </View>
  </View>
);

const ReviewCard = ({
  item,
  onReply,
}: {
  item: PublicReview;
  onReply: (review: PublicReview) => void;
}) => (
  <View className="mb-4 rounded-2xl border border-gray-200 bg-white p-4">
    <View className="flex-row items-center">
      {item.customer.avatar ? (
        <Image
          source={{ uri: item.customer.avatar }}
          className="h-10 w-10 rounded-full"
        />
      ) : (
        <View className="h-10 w-10 items-center justify-center rounded-full bg-blue-100">
          <Text className="font-bold text-[#143d7b]">
            {item.customer.name.charAt(0).toUpperCase()}
          </Text>
        </View>
      )}
      <View className="ml-3 flex-1">
        <Text numberOfLines={1} className="text-base font-bold text-gray-900">
          {item.customer.name}
        </Text>
        <Text className="text-xs text-gray-500">
          {formatDate(item.createdAt)}
        </Text>
      </View>
      <Stars rating={item.rating} />
    </View>

    <Text
      className={`mt-3 text-sm ${item.comment ? "text-gray-900" : "italic text-gray-500"}`}>
      {item.comment || "No comment, rating only."}
    </Text>

    {item.reply && (
      <View className="mt-3 rounded-xl bg-blue-50 p-3">
        <Text className="text-xs font-bold text-[#143d7b]">
          Your reply
          {item.reply.repliedAt ? `, ${formatDate(item.reply.repliedAt)}` : ""}
        </Text>
        <Text className="mt-1 text-sm text-gray-900">{item.reply.text}</Text>
      </View>
    )}

    <Pressable
      onPress={() => onReply(item)}
      hitSlop={8}
      accessibilityRole="button"
      className="mt-3 flex-row items-center self-end rounded-full border border-[#143d7b] px-4 py-2">
      <Ionicons
        name={item.reply ? "create-outline" : "return-down-forward"}
        size={16}
        color="#143d7b"
      />
      <Text className="ml-1 text-sm font-semibold text-[#143d7b]">
        {item.reply ? "Edit reply" : "Reply"}
      </Text>
    </Pressable>
  </View>
);

export default function RestaurantReviews() {
  const [restaurantId, setRestaurantId] = useState<string | null>(null);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [reviews, setReviews] = useState<PublicReview[]>([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");

  // The review being replied to (null = the reply box is closed)
  const [selected, setSelected] = useState<PublicReview | null>(null);
  const [replyText, setReplyText] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      setError("");
      const restaurant = await getMyRestaurant();
      if (!restaurant) throw new Error("Create your restaurant first.");

      const data = await getRestaurantReviews(restaurant._id);
      setRestaurantId(restaurant._id);
      setSummary(data.summary);
      setReviews(data.reviews);
      setPage(1);
      setPages(data.pages);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load reviews.");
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

  const loadMore = async () => {
    if (!restaurantId || loadingMore || refreshing || page >= pages) return;

    try {
      setLoadingMore(true);
      const data = await getRestaurantReviews(restaurantId, page + 1);
      setReviews((current) => {
        const known = new Set(current.map((r) => r._id));
        return [...current, ...data.reviews.filter((r) => !known.has(r._id))];
      });
      setPage(page + 1);
      setPages(data.pages);
    } catch (e) {
      Alert.alert(
        "Could not load more reviews",
        e instanceof Error ? e.message : "Something went wrong.",
      );
    } finally {
      setLoadingMore(false);
    }
  };

  const openReply = (review: PublicReview) => {
    setSelected(review);
    setReplyText(review.reply?.text ?? "");
  };

  const closeReply = () => {
    if (!saving) setSelected(null);
  };

  // Empty text removes the reply
  const saveReply = async (text: string) => {
    if (!selected) return;

    try {
      setSaving(true);
      const updated = await replyToReview(selected._id, text);
      const reply = updated.reply?.text
        ? { text: updated.reply.text, repliedAt: updated.reply.repliedAt }
        : null;
      setReviews((current) =>
        current.map((r) => (r._id === selected._id ? { ...r, reply } : r)),
      );
      setSelected(null);
    } catch (e) {
      Alert.alert(
        "Could not save reply",
        e instanceof Error ? e.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  const confirmRemove = () =>
    Alert.alert("Remove reply?", "Customers will no longer see it.", [
      { text: "Keep", style: "cancel" },
      {
        text: "Remove",
        style: "destructive",
        onPress: () => void saveReply(""),
      },
    ]);

  const goBack = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/restaurant/restaurantProfile");
  };

  const canSave = replyText.trim().length > 0 && !saving;

  return (
    <View className="flex-1 bg-white px-4 pt-16">
      <View className="mb-4 flex-row items-center">
        <Pressable
          onPress={goBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          className="mr-3 h-10 w-10 items-center justify-center rounded-full bg-blue-50">
          <Ionicons name="arrow-back" size={22} color="#143d7b" />
        </Pressable>
        <Text className="text-2xl font-bold text-[#143d7b]">Reviews</Text>
      </View>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#143d7b" />
        </View>
      ) : error && !summary ? (
        <View className="flex-1 items-center justify-center px-6">
          <Ionicons name="cloud-offline-outline" size={48} color="#9ca3af" />
          <Text className="mt-3 text-center text-base text-gray-700">
            {error}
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
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <ReviewCard item={item} onReply={openReply} />
          )}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 24 }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
          }
          onEndReached={() => void loadMore()}
          onEndReachedThreshold={0.4}
          ListHeaderComponent={
            summary && summary.count > 0 ? (
              <SummaryCard summary={summary} />
            ) : null
          }
          ListFooterComponent={
            loadingMore ? <ActivityIndicator color="#143d7b" /> : null
          }
          ListEmptyComponent={
            <View className="items-center pt-24">
              <Ionicons name="star-outline" size={56} color="#9ca3af" />
              <Text className="mt-4 text-lg font-bold text-gray-900">
                No reviews yet
              </Text>
              <Text className="mt-1 text-center text-sm text-gray-600">
                Customers can review you after a completed booking.
              </Text>
            </View>
          }
        />
      )}

      {/* Reply box */}
      <Modal
        visible={!!selected}
        transparent
        animationType="fade"
        onRequestClose={closeReply}>
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 justify-center bg-black/60 p-5">
          <View className="rounded-3xl bg-white p-6">
            <Text className="text-xl font-bold text-gray-900">
              {selected?.reply ? "Edit reply" : "Reply"} to{" "}
              {selected?.customer.name}
            </Text>
            <Text className="mt-1 text-xs text-gray-600">
              Everyone who opens your restaurant can see this.
            </Text>

            <TextInput
              value={replyText}
              onChangeText={setReplyText}
              editable={!saving}
              placeholder="Thank the customer or answer their comment"
              placeholderTextColor="#6b7280"
              multiline
              maxLength={MAX_REVIEW_LENGTH}
              textAlignVertical="top"
              className="mt-4 h-32 rounded-xl border border-gray-300 bg-gray-50 p-3 text-base text-gray-900"
            />
            <Text className="mt-1 self-end text-xs text-gray-500">
              {replyText.length}/{MAX_REVIEW_LENGTH}
            </Text>

            <View className="mt-4 flex-row gap-3">
              <Pressable
                onPress={closeReply}
                disabled={saving}
                className="flex-1 items-center rounded-xl bg-gray-100 py-3.5">
                <Text className="font-semibold text-gray-700">Cancel</Text>
              </Pressable>
              <Pressable
                onPress={() => void saveReply(replyText.trim())}
                disabled={!canSave}
                className={`flex-1 items-center rounded-xl py-3.5 ${
                  canSave ? "bg-[#143d7b]" : "bg-gray-400"
                }`}>
                {saving ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text className="font-semibold text-white">Save reply</Text>
                )}
              </Pressable>
            </View>

            {selected?.reply && (
              <Pressable
                onPress={confirmRemove}
                disabled={saving}
                className="mt-4 items-center">
                <Text className="text-sm font-semibold text-red-600">
                  Remove reply
                </Text>
              </Pressable>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
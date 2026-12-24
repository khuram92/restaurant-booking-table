import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { createMenuItem, updateMenuItem, type MenuItem } from "../api/menuApi";
import { uniqueNames } from "../utils/validation";
import ImageUploader from "./ImageUploader";
import { Field } from "./RestaurantForm";

const COMMON_CATEGORIES = ["Starters", "Main Course", "Drinks", "Desserts"];

type Props = {
  item: MenuItem | null; // null = a new item
  categories: string[]; // categories already on the menu
  onSaved: (item: MenuItem) => void;
  onClose: () => void;
};

export default function MenuItemForm({
  item,
  categories,
  onSaved,
  onClose,
}: Props) {
  const [name, setName] = useState(item?.name ?? "");
  const [category, setCategory] = useState(item?.category ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [description, setDescription] = useState(item?.description ?? "");
  const [images, setImages] = useState<string[]>(
    item?.image ? [item.image] : [],
  );
  const [saving, setSaving] = useState(false);

  const suggestions = uniqueNames([...categories, ...COMMON_CATEGORIES]);

  const close = () => {
    if (!saving) onClose();
  };

  const save = async () => {
    if (!name.trim() || !category.trim()) {
      Alert.alert("Missing information", "Enter a name and a category.");
      return;
    }
    if (!Number(price)) {
      Alert.alert("Missing information", "Enter the price in rupees.");
      return;
    }

    const input = {
      name: name.trim(),
      category: category.trim(),
      price: Number(price),
      description: description.trim(),
      image: images[0] ?? "",
    };

    try {
      setSaving(true);
      onSaved(
        item
          ? await updateMenuItem(item._id, input)
          : await createMenuItem(input),
      );
    } catch (error) {
      Alert.alert(
        "Could not save",
        error instanceof Error ? error.message : "Something went wrong.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1 bg-white">
        <ScrollView
          className="flex-1 px-4"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingTop: 64, paddingBottom: 48 }}>
          <Text className="mb-6 text-2xl font-bold text-[#143d7b]">
            {item ? "Edit item" : "Add item"}
          </Text>

          <Field
            label="Name"
            required
            value={name}
            onChangeText={setName}
            placeholder="e.g. Chicken Karahi"
            maxLength={100}
          />
          <Field
            label="Price (Rs)"
            required
            value={price}
            onChangeText={(text) => setPrice(text.replace(/\D/g, ""))}
            placeholder="e.g. 1200"
            keyboardType="number-pad"
            maxLength={7}
          />
          <Field
            label="Category"
            required
            value={category}
            onChangeText={setCategory}
            placeholder="e.g. Main Course"
            maxLength={50}
          />
          <View className="-mt-2 mb-4 flex-row flex-wrap">
            {suggestions.map((name) => (
              <Pressable
                key={name}
                onPress={() => setCategory(name)}
                accessibilityRole="button"
                className="mb-2 mr-2 rounded-full border border-gray-300 bg-gray-50 px-3 py-1">
                <Text className="text-sm text-gray-600">{name}</Text>
              </Pressable>
            ))}
          </View>
          <Field
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="What's in it, how spicy it is, how many it serves"
            multiline
            maxLength={500}
            textAlignVertical="top"
            style={{ minHeight: 90 }}
          />

          <Text className="mb-1 text-sm font-semibold text-gray-900">
            Photo
          </Text>
          <ImageUploader
            images={images}
            onChange={setImages}
            maxImages={1}
            helperText="One photo of the dish (optional)."
          />

          <Pressable
            onPress={save}
            disabled={saving}
            accessibilityRole="button"
            className={`mt-4 items-center rounded-full py-4 ${
              saving ? "bg-blue-400" : "bg-[#143d7b]"
            }`}>
            {saving ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-lg font-bold text-white">
                {item ? "Save changes" : "Add to menu"}
              </Text>
            )}
          </Pressable>
          <Pressable
            onPress={close}
            disabled={saving}
            accessibilityRole="button"
            className="mt-3 items-center rounded-full border border-gray-300 py-4">
            <Text className="text-lg font-semibold text-gray-900">Cancel</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

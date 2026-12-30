import mongoose, { Document, Model, Schema } from "mongoose";

export interface IRestaurant extends Document {
  owner?: mongoose.Types.ObjectId;
  name: string;
  cuisines?: string;
  city?: string;
  province?: string;
  address?: string;
  phone?: string;
  description?: string;
  images: string[];
  openingTime?: string;
  closingTime?: string;
  discountPercent: number;
  discountWeekdays: number[];
  discountUntil: string;
  closedWeekdays: number[];
  closedDates: string[];
  rating: number;
  reviewCount: number;
  floorNumbers: string[];
  availableSeats: number;
  seatingTypes: string[];
  menuCategories: string[];
  latitude?: number;
  longitude?: number;
  isActive: boolean;
  isFeatured: boolean;
}

const restaurantSchema = new Schema<IRestaurant>(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      sparse: true,
    },
    name: { type: String, required: true, trim: true },
    cuisines: { type: String },
    city: { type: String, trim: true },
    province: { type: String, trim: true },
    address: { type: String, trim: true },
    phone: { type: String, trim: true },
    description: { type: String },
    images: { type: [String], default: [] },
    isFeatured: { type: Boolean, default: false },
    openingTime: { type: String },
    closingTime: { type: String },
    closedWeekdays: { type: [Number], default: [] }, // 0 = Sunday
    closedDates: { type: [String], default: [] }, // "YYYY-MM-DD"
    discountPercent: { type: Number, default: 0, min: 0, max: 90 }, // off food, 0 = none
    discountWeekdays: { type: [Number], default: [] }, // 0 = Sunday, empty = every day
    discountUntil: { type: String, default: "" }, // "YYYY-MM-DD", empty = no end date
    rating: { type: Number, default: 0, min: 0, max: 5 },
    floorNumbers: { type: [String], default: [] },
    availableSeats: { type: Number, default: 0, min: 0 },
    seatingTypes: { type: [String], default: [] },
    menuCategories: { type: [String], default: [] }, // the order they show in the menu
    reviewCount: { type: Number, default: 0, min: 0 },
    latitude: { type: Number, min: -90, max: 90 },
    longitude: { type: Number, min: -180, max: 180 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

const Restaurant: Model<IRestaurant> = mongoose.model<IRestaurant>(
  "Restaurant",
  restaurantSchema,
);

export default Restaurant;

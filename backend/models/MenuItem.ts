import mongoose, { Document, Model, Schema } from "mongoose";

export interface IMenuItem extends Document {
  restaurant: mongoose.Types.ObjectId;
  name: string;
  description?: string;
  category: string;
  price: number; // whole rupees
  image?: string;
  isAvailable: boolean;
}

const menuItemSchema = new Schema<IMenuItem>(
  {
    restaurant: {
      type: Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, trim: true, maxlength: 500 },
    category: { type: String, required: true, trim: true, maxlength: 50 },
    price: { type: Number, required: true, min: 1, max: 1_000_000 },
    image: { type: String },
    isAvailable: { type: Boolean, default: true },
  },
  { timestamps: true },
);

// A restaurant's menu, grouped by category
menuItemSchema.index({ restaurant: 1, category: 1, name: 1 });

const MenuItem: Model<IMenuItem> = mongoose.model<IMenuItem>(
  "MenuItem",
  menuItemSchema,
);

export default MenuItem;
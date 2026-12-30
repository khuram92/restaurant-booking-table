import mongoose, { Document, Model, Schema } from "mongoose";

// A dish as it was when it was ordered, so later menu changes don't affect it
export interface IOrderItem {
  menuItem: mongoose.Types.ObjectId;
  name: string;
  price: number;
  quantity: number;
  image?: string;
}
export interface IBooking extends Document {
  customer: mongoose.Types.ObjectId;
  restaurant: mongoose.Types.ObjectId;
  date: Date;
  time: string;
  guests: number;
  seatingType: string;
  request?: string;
  floor: string;
  items: IOrderItem[];
  discountPercent: number;
  foodDiscount: number;
  foodTotal: number;

  status: "pending" | "confirmed" | "rejected" | "completed" | "cancelled";
}
const orderItemSchema = new Schema<IOrderItem>(
  {
    menuItem: { type: Schema.Types.ObjectId, ref: "MenuItem", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1 },
    image: { type: String },
  },
  { _id: false },
);

const bookingSchema = new Schema<IBooking>(
  {
    customer: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    date: { type: Date, required: true },
    time: { type: String, required: true },
    guests: { type: Number, required: true, min: 1, max: 500 },
    seatingType: { type: String, required: true },
    request: { type: String, maxlength: 1000 },
    floor: { type: String }, // enforced in createBooking; older bookings may lack it
    items: { type: [orderItemSchema], default: [] }, // food ordered in advance
    discountPercent: { type: Number, default: 0, min: 0 },
    foodDiscount: { type: Number, default: 0, min: 0 }, // rupees taken off
    foodTotal: { type: Number, default: 0, min: 0 },
    status: {
      type: String,
      enum: ["pending", "confirmed", "rejected", "completed", "cancelled"],
      default: "pending",
    },
  },
  { timestamps: true },
);

// "My bookings" (getMyBookings)
bookingSchema.index({ customer: 1, date: -1, createdAt: -1 });
// Owner lists, status filters, and the per-slot seat count in createBooking
bookingSchema.index({ restaurant: 1, date: 1, time: 1, status: 1 });

const Booking: Model<IBooking> = mongoose.model<IBooking>(
  "Booking",
  bookingSchema,
);

export default Booking;

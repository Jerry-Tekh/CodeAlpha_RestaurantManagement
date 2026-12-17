import mongoose from "mongoose";
const tableSchema = new mongoose.Schema({
  number: { type: String, required: true, unique: true, trim: true },
  capacity: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ["available","occupied","maintenance"], default: "available" }
}, { timestamps: true });
export const RestaurantTable = mongoose.model("RestaurantTable", tableSchema);

import "dotenv/config";
import mongoose from "mongoose";
import { Product } from "../models/Product.js";
import { resolveMongoUri } from "../config/db.js";

const uri = resolveMongoUri();
if (!uri) {
  console.error("Configure MongoDB in novasa-backend/.env");
  process.exit(1);
}

await mongoose.connect(uri);

// Find and remove old Twinklingz/jewelry products (SKU starts with nec-, bra-, or not NV-)
const result = await Product.deleteMany({
  $or: [
    { sku: { $regex: "^(nec|bra)-", $options: "i" } },
    { sku: { $not: { $regex: "^NV-", $options: "i" } } },
  ],
});

console.log(`Cleaned up ${result.deletedCount} old jewelry/Twinklingz products.`);

// Find products with no valid images
const noImages = await Product.find({
  $or: [
    { image: { $in: ["", null, undefined] } },
    { images: { $size: 0 } },
  ],
});

if (noImages.length > 0) {
  console.log(`Found ${noImages.length} products with no images.`);
  console.log("Products with missing images:", noImages.map((p) => ({ sku: p.sku, name: p.name })));
}

await mongoose.disconnect();
console.log("Cleanup complete!");

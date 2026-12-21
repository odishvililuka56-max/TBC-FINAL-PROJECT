import dotenv from 'dotenv';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Product from '../src/models/Product.js';
import User from '../src/models/User.js';
import { connectToShopDatabase } from '../src/utils/database.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });
const products = [
  ...JSON.parse(fs.readFileSync(path.join(__dirname, '../seed-data/components.json'), 'utf8')),
  ...JSON.parse(fs.readFileSync(path.join(__dirname, '../seed-data/expanded-products.json'), 'utf8')),
];

async function seed() {
  await connectToShopDatabase(process.env.MONGODB_URI);
  console.log(`MongoDB connected: ${mongoose.connection.name}`);

  let created = 0, updated = 0;
  for (const item of products) {
    const { slug, ...seedData } = item;
    const existing = await Product.findOne({ slug }).select('priceIsEstimate stockIsDemo imageUrl imageStatus price oldPrice regularPrice discountPercent isOnSale promotionLabel promotionEndsAt discountIsDemo').lean();
    const data = {
      ...seedData,
      imageUrl: seedData.imageUrl || '',
      slug,
    };
    if (existing?.imageStatus === 'manual' && existing?.imageUrl) {
      for (const key of ['imageUrl','imageStatus','imageMatchType','imageAttribution','imageSourceUrl','imageLicense','imageLicenseUrl','imageUsageNote','imageIsRepresentative']) delete data[key];
    }
    if (!seedData.imageUrl && existing?.imageUrl && !existing.imageUrl.startsWith('/images/catalog/')) {
      delete data.imageUrl;
      delete data.imageStatus;
      delete data.imageAttribution;
      delete data.imageSourceUrl;
      delete data.imageLicense;
      delete data.imageLicenseUrl;
    }
    // Once an admin marks a real price or real inventory value, later seed runs preserve it.
    if (existing?.priceIsEstimate === false) {
      delete data.price;
      delete data.oldPrice;
      delete data.regularPrice;
      delete data.discountPercent;
      delete data.isOnSale;
      delete data.promotionLabel;
      delete data.promotionEndsAt;
      delete data.discountIsDemo;
      delete data.priceIsEstimate;
    }
    if (existing?.stockIsDemo === false) {
      delete data.stock;
      delete data.stockStatus;
      delete data.stockIsDemo;
    }
    const result = await Product.updateOne({ slug }, { $set: data }, { upsert: true, runValidators: true });
    if (result.upsertedCount) created++;
    else if (result.modifiedCount) updated++;
  }

  // Retire an inaccurate legacy item from the user's earlier component export.
  await Product.updateOne(
    { slug: 'asus-dual-rtx-4080-oc-12gb' },
    { $set: { active: false, needsReview: true, reviewNote: 'ძველი არასწორი ჩანაწერია; ჩანაცვლებულია ASUS TUF RTX 4080 SUPER 16GB-ით.' } }
  );

  if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    const email = process.env.ADMIN_EMAIL.toLowerCase().trim();
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await User.updateOne(
      { email },
      { $set: { name: process.env.ADMIN_NAME || 'DevShop Admin', email, passwordHash, role: 'admin', isActive: true } },
      { upsert: true, runValidators: true }
    );
    console.log(`Admin account ready: ${email}`);
  } else {
    console.log('Admin not seeded: set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env');
  }

  const [activeCount, inStock, outOfStock, users] = await Promise.all([
    Product.countDocuments({ active: true }),
    Product.countDocuments({ active: true, stock: { $gt: 0 } }),
    Product.countDocuments({ active: true, stock: { $lte: 0 } }),
    User.countDocuments(),
  ]);
  console.log(`Seed complete: ${created} created, ${updated} updated.`);
  console.log(`Active products: ${activeCount}; In stock: ${inStock}; Out of stock: ${outOfStock}.`);
  console.log(`Users collection currently contains ${users} account(s). New registrations are saved automatically.`);
  await mongoose.disconnect();
}

seed().catch(async err => {
  console.error('Seed failed:', err.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

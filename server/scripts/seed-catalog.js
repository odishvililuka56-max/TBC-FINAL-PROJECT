import dotenv from 'dotenv';
import mongoose from 'mongoose';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Product from '../src/models/Product.js';
import { connectToShopDatabase } from '../src/utils/database.js';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const serverDir = path.resolve(scriptDir, '..');
dotenv.config({ path: path.join(serverDir, '.env') });

const products = [
  ...JSON.parse(fs.readFileSync(path.join(serverDir, 'seed-data', 'components.json'), 'utf8')),
  ...JSON.parse(fs.readFileSync(path.join(serverDir, 'seed-data', 'expanded-products.json'), 'utf8')),
];

async function seedCatalog() {
  await connectToShopDatabase(process.env.MONGODB_URI);
  const result = await Product.bulkWrite(products.map(product => ({
    updateOne: {
      filter: { slug: product.slug },
      update: { $setOnInsert: product },
      upsert: true,
    },
  })), { ordered: false });

  const removedPlaceholders = await Product.updateMany(
    { imageUrl: { $regex: '^/images/catalog/' } },
    { $set: { imageUrl: '', imageStatus: 'no-open-license-match', imageAttribution: '', imageSourceUrl: '', imageLicense: '', imageLicenseUrl: '' } },
  );
  await Product.updateMany(
    { $or: [{ imageUrl: '' }, { imageUrl: null }, { imageUrl: { $exists: false } }], imageStatus: { $ne: 'verified-open-license' } },
    { $set: { imageStatus: 'no-open-license-match' } },
  );

  const licensedPhotos = products.filter(product => product.imageStatus === 'verified-open-license');
  for (const product of licensedPhotos) {
    const localImagePath = path.resolve(serverDir, '..', 'client', 'public', product.imageUrl.slice(1));
    if (product.imageUrl.startsWith('/images/') && !fs.existsSync(localImagePath)) {
      throw new Error(`Licensed image asset is missing: ${product.imageUrl}`);
    }
    await Product.updateOne(
      { slug: product.slug, $or: [{ imageUrl: '' }, { imageUrl: { $regex: '^/images/catalog/' } }, { imageSourceUrl: product.imageSourceUrl }] },
      { $set: {
        imageUrl: product.imageUrl,
        imageStatus: product.imageStatus,
        imageAttribution: product.imageAttribution,
        imageSourceUrl: product.imageSourceUrl,
        imageLicense: product.imageLicense,
        imageLicenseUrl: product.imageLicenseUrl,
      } },
      { runValidators: true },
    );
  }

  const [total, active, missingImages, remainingPlaceholders, verifiedPhotos] = await Promise.all([
    Product.countDocuments(),
    Product.countDocuments({ active: true }),
    Product.countDocuments({ $or: [{ imageUrl: '' }, { imageUrl: null }, { imageUrl: { $exists: false } }] }),
    Product.countDocuments({ imageUrl: { $regex: '^/images/catalog/' } }),
    Product.countDocuments({ imageStatus: 'verified-open-license' }),
  ]);
  if (remainingPlaceholders) throw new Error(`${remainingPlaceholders} generic category image(s) remain assigned.`);
  console.log(`Connected to MongoDB database: ${mongoose.connection.name}`);
  console.log(`Catalog complete: ${result.upsertedCount} new products; ${removedPlaceholders.modifiedCount} generic image(s) removed.`);
  console.log(`Products: ${total} total, ${active} active; ${verifiedPhotos} verified open-license photo(s), ${missingImages} without a matched photo.`);
}

seedCatalog().then(() => mongoose.disconnect()).catch(async error => {
  console.error('Catalog seed failed:', error.message);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});

import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'CPU', 'GPU', 'MOTHERBOARD', 'RAM', 'STORAGE', 'PSU', 'CASE', 'COOLER', 'FAN',
  'MONITOR', 'KEYBOARD', 'MOUSE', 'HEADSET', 'PERIPHERAL', 'OTHER'
];

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 160 },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
  brand: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, required: true, enum: PRODUCT_CATEGORIES, index: true },
  price: { type: Number, required: true, min: 0 },
  regularPrice: { type: Number, min: 0, default: null },
  oldPrice: { type: Number, min: 0, default: null },
  discountPercent: { type: Number, min: 0, max: 90, default: 0 },
  isOnSale: { type: Boolean, default: false, index: true },
  promotionLabel: { type: String, default: '' },
  promotionEndsAt: { type: Date, default: null },
  discountIsDemo: { type: Boolean, default: false },
  // Single source of truth: stock > 0 means in-stock; stock === 0 means out-of-stock.
  stock: { type: Number, min: 0, default: 0, index: true },
  stockStatus: { type: String, enum: ['in-stock', 'out-of-stock'], default: 'out-of-stock', index: true },
  imageUrl: { type: String, default: '' },
  imageStatus: { type: String, enum: ['verified-open-license', 'no-open-license-match', 'manual', 'unreviewed', 'product-reference', 'representative-image'], default: 'unreviewed' },
  imageMatchType: { type: String, enum: ['exact', 'representative', 'manual', 'unknown'], default: 'unknown' },
  imageUsageNote: { type: String, default: '' },
  imageIsRepresentative: { type: Boolean, default: false },
  imageAttribution: { type: String, default: '' },
  imageSourceUrl: { type: String, default: '' },
  imageLicense: { type: String, default: '' },
  imageLicenseUrl: { type: String, default: '' },
  summary: { type: String, default: '', maxlength: 500 },
  description: { type: String, default: '', maxlength: 5000 },
  specs: { type: mongoose.Schema.Types.Mixed, default: {} },
  isFeatured: { type: Boolean, default: false },
  active: { type: Boolean, default: true, index: true },
  needsReview: { type: Boolean, default: false },
  reviewNote: { type: String, default: '' },
  // The seed catalogue is illustrative. Replace these flags when verified store data is entered.
  priceIsEstimate: { type: Boolean, default: false },
  stockIsDemo: { type: Boolean, default: false },
  catalogSource: { type: String, default: 'admin' },
}, { timestamps: true, strict: true, collection: 'products' });

productSchema.pre('validate', function () {
  this.stockStatus = Number(this.stock) > 0 ? 'in-stock' : 'out-of-stock';

  // A discount is driven by a single regular price + percentage.
  // Admin/API writes update the calculated sale price before persistence.
  if (this.regularPrice == null && this.price != null) this.regularPrice = Number(this.price);
  const regular = Number(this.regularPrice);
  const percent = Math.min(90, Math.max(0, Number(this.discountPercent || 0)));
  this.discountPercent = percent;
  if (Number.isFinite(regular) && percent > 0) {
    this.price = Math.round(regular * (1 - percent / 100));
    this.oldPrice = regular;
    this.isOnSale = true;
  } else {
    if (Number.isFinite(regular)) this.price = regular;
    this.oldPrice = null;
    this.isOnSale = false;
    this.promotionLabel = '';
    this.promotionEndsAt = null;
  }
});
productSchema.index({ name: 'text', brand: 'text', summary: 'text' });
productSchema.index({ category: 1, stock: 1, active: 1, price: 1 });
productSchema.index({ isOnSale: 1, active: 1, promotionEndsAt: 1 });
export default mongoose.model('Product', productSchema);

import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import Product, { PRODUCT_CATEGORIES } from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = Router();
const validate = req => { const r = validationResult(req); if (!r.isEmpty()) throw new HttpError(400, 'პროდუქტის მონაცემები არასწორია.', r.array()); };
const withStockStatus = product => product ? ({ ...product, stockStatus: Number(product.stock) > 0 ? 'in-stock' : 'out-of-stock' }) : product;
const slugify = value => value.toLowerCase().trim().replace(/[^a-z0-9ა-ჰ]+/g, '-').replace(/^-|-$/g, '').replace(/-+/g, '-');
const productRules = [
  body('name').trim().isLength({ min: 2, max: 160 }),
  body('brand').trim().isLength({ min: 1, max: 80 }),
  body('category').isIn(PRODUCT_CATEGORIES),
  body('price').isFloat({ min: 0 }),
  body('discountPercent').optional().isFloat({ min: 0, max: 90 }),
  body('stock').optional().isInt({ min: 0 }),
  body('imageUrl').optional({ values: 'falsy' }).custom(value => !value || /^https?:\/\//i.test(value) || /^\/images\//.test(value)),
];

router.get('/', asyncHandler(async (req, res) => {
  const { q, category, brand, sort = 'newest', featured, onSale, page = 1, limit = 24, minPrice, maxPrice, availability } = req.query;
  const filter = { active: true };
  if (category && category !== 'all') filter.category = String(category).toUpperCase();
  if (brand) filter.brand = new RegExp(`^${String(brand).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');
  if (featured === 'true') filter.isFeatured = true;
  if (onSale === 'true') { filter.isOnSale = true; filter.$or = [{ promotionEndsAt: null }, { promotionEndsAt: { $exists: false } }, { promotionEndsAt: { $gt: new Date() } }]; }
  if (availability === 'in-stock') filter.stock = { $gt: 0 };
  if (availability === 'out-of-stock') filter.stock = { $lte: 0 };
  if (q) filter.$text = { $search: String(q).slice(0, 80) };
  if (minPrice !== undefined || maxPrice !== undefined) filter.price = { ...(minPrice !== undefined ? { $gte: Number(minPrice) } : {}), ...(maxPrice !== undefined ? { $lte: Number(maxPrice) } : {}) };
  const pageNumber = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(60, Math.max(1, Number(limit) || 24));
  const sortMap = {
    newest: { createdAt: -1, _id: -1 },
    price_asc: { price: 1, _id: 1 },
    price_desc: { price: -1, _id: 1 },
    name: { name: 1, _id: 1 },
    popular: { isFeatured: -1, createdAt: -1, _id: -1 },
  };
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sortMap[sort] || sortMap.newest).skip((pageNumber - 1) * pageSize).limit(pageSize).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, items: items.map(withStockStatus), pagination: { page: pageNumber, limit: pageSize, total, pages: Math.ceil(total / pageSize) } });
}));

router.get('/discounted', asyncHandler(async (req, res) => {
  const pageNumber = Math.max(1, Number(req.query.page) || 1);
  const pageSize = Math.min(60, Math.max(1, Number(req.query.limit) || 24));
  const filter = { active: true, isOnSale: true, $or: [{ promotionEndsAt: null }, { promotionEndsAt: { $exists: false } }, { promotionEndsAt: { $gt: new Date() } }] };
  const [items, total] = await Promise.all([
    Product.find(filter).sort({ discountPercent: -1, createdAt: -1 }).skip((pageNumber - 1) * pageSize).limit(pageSize).lean(),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, items: items.map(withStockStatus), pagination: { page: pageNumber, limit: pageSize, total, pages: Math.ceil(total / pageSize) } });
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  const categories = await Product.aggregate([{ $match: { active: true } }, { $group: { _id: '$category', count: { $sum: 1 }, inStock: { $sum: { $cond: [{ $gt: ['$stock', 0] }, 1, 0] } }, outOfStock: { $sum: { $cond: [{ $lte: ['$stock', 0] }, 1, 0] } } } }, { $sort: { _id: 1 } }]);
  res.json({ success: true, items: categories });
}));
router.get('/admin/all', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const items = await Product.find().sort({ createdAt: -1 }).lean();
  res.json({ success: true, items: items.map(withStockStatus) });
}));
router.get('/:slug', asyncHandler(async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug, active: true }).lean();
  if (!product) throw new HttpError(404, 'პროდუქტი ვერ მოიძებნა.');
  const related = await Product.find({ category: product.category, active: true, _id: { $ne: product._id } }).limit(4).lean();
  res.json({ success: true, product: withStockStatus(product), related: related.map(withStockStatus) });
}));

router.post('/', requireAuth, requireAdmin, productRules, asyncHandler(async (req, res) => {
  validate(req);
  const payload = { ...req.body, slug: req.body.slug ? slugify(req.body.slug) : slugify(req.body.name) };
  const regularPrice = Number(payload.regularPrice ?? payload.price);
  const discountPercent = Math.min(90, Math.max(0, Number(payload.discountPercent || 0)));
  payload.regularPrice = regularPrice;
  payload.discountPercent = discountPercent;
  payload.price = discountPercent > 0 ? Math.round(regularPrice * (1 - discountPercent / 100)) : regularPrice;
  payload.oldPrice = discountPercent > 0 ? regularPrice : null;
  payload.isOnSale = discountPercent > 0;
  payload.promotionLabel = discountPercent > 0 ? (payload.promotionLabel || 'საახალწლო შეთავაზება') : '';
  payload.promotionEndsAt = discountPercent > 0 ? (payload.promotionEndsAt || '2027-01-05T23:59:59.000Z') : null;
  payload.discountIsDemo = Boolean(payload.discountIsDemo ?? payload.priceIsEstimate);
  payload.stockStatus = Number(payload.stock) > 0 ? 'in-stock' : 'out-of-stock';
  payload.imageStatus = payload.imageUrl ? 'manual' : 'no-open-license-match';
  payload.imageAttribution = '';
  payload.imageSourceUrl = '';
  payload.imageLicense = '';
  payload.imageLicenseUrl = '';
  if (!payload.slug) throw new HttpError(400, 'პროდუქტის slug ვერ შეიქმნა.');
  const product = await Product.create(payload);
  res.status(201).json({ success: true, product: withStockStatus(product.toObject()) });
}));
router.put('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const allowed = ['name','slug','brand','category','price','regularPrice','oldPrice','discountPercent','isOnSale','promotionLabel','promotionEndsAt','discountIsDemo','stock','imageUrl','summary','description','specs','isFeatured','active','needsReview','reviewNote','priceIsEstimate','stockIsDemo','catalogSource'];
  const update = Object.fromEntries(Object.entries(req.body).filter(([k]) => allowed.includes(k)));
  if (update.slug) update.slug = slugify(update.slug);
  if (Object.hasOwn(update, 'regularPrice') || Object.hasOwn(update, 'price') || Object.hasOwn(update, 'discountPercent')) {
    const current = await Product.findById(req.params.id).select('price regularPrice discountPercent').lean();
    if (!current) throw new HttpError(404, 'პროდუქტი ვერ მოიძებნა.');
    const regularPrice = Number(update.regularPrice ?? (Object.hasOwn(update, 'price') ? update.price : current.regularPrice ?? current.price));
    const discountPercent = Math.min(90, Math.max(0, Number(update.discountPercent ?? current.discountPercent ?? 0)));
    update.regularPrice = regularPrice;
    update.discountPercent = discountPercent;
    update.price = discountPercent > 0 ? Math.round(regularPrice * (1 - discountPercent / 100)) : regularPrice;
    update.oldPrice = discountPercent > 0 ? regularPrice : null;
    update.isOnSale = discountPercent > 0;
    update.promotionLabel = discountPercent > 0 ? (update.promotionLabel || 'საახალწლო შეთავაზება') : '';
    if (discountPercent === 0) update.promotionEndsAt = null;
    else if (!Object.hasOwn(update, 'promotionEndsAt') || !update.promotionEndsAt) update.promotionEndsAt = '2027-01-05T23:59:59.000Z';
  }
  if (Object.hasOwn(update, 'stock')) update.stockStatus = Number(update.stock) > 0 ? 'in-stock' : 'out-of-stock';
  if (Object.hasOwn(update, 'imageUrl')) {
    update.imageStatus = update.imageUrl ? 'manual' : 'no-open-license-match';
    update.imageAttribution = '';
    update.imageSourceUrl = '';
    update.imageLicense = '';
    update.imageLicenseUrl = '';
  }
  if (update.name && !update.slug) update.slug = slugify(update.name);
  const product = await Product.findByIdAndUpdate(req.params.id, update, { new: true, runValidators: true });
  if (!product) throw new HttpError(404, 'პროდუქტი ვერ მოიძებნა.');
  res.json({ success: true, product: withStockStatus(product.toObject()) });
}));
router.delete('/:id', requireAuth, requireAdmin, asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) throw new HttpError(404, 'პროდუქტი ვერ მოიძებნა.');
  res.json({ success: true, message: 'პროდუქტი წაიშალა.' });
}));
export default router;

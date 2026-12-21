import { Router } from 'express';
import Product from '../models/Product.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { createBuildRecommendations } from '../utils/buildRecommendations.js';
import { recommendCatalogProducts } from '../utils/assistantEngine.js';

const router = Router();
router.post('/builds', asyncHandler(async (req, res) => {
  const budget = Number(req.body.budget);
  const focus = String(req.body.focus || 'balanced');
  if (!Number.isFinite(budget) || budget < 100 || budget > 500000) {
    throw new HttpError(400, 'ბიუჯეტი უნდა იყოს 100–500000 ლარის ფარგლებში.');
  }
  if (!['balanced', 'gaming', 'work'].includes(focus)) {
    throw new HttpError(400, 'აირჩიეთ გამოყენების სწორი ტიპი.');
  }

  const products = await Product.find({ active: true })
    .select('name slug category price stock specs active priceIsEstimate stockIsDemo')
    .lean();
  res.json({ success: true, ...createBuildRecommendations(products, budget, focus) });
}));

router.post('/assistant', asyncHandler(async (req, res) => {
  const message = String(req.body.message || '').trim();
  if (message.length < 5 || message.length > 2000) throw new HttpError(400, 'შეიყვანეთ შეკითხვა (5–2000 სიმბოლო).');
  const products = await Product.find({ active: true })
    .select('name slug brand category price regularPrice oldPrice discountPercent isOnSale stock stockStatus imageUrl summary description specs active priceIsEstimate stockIsDemo')
    .lean();
  const result = recommendCatalogProducts(products, { message });
  res.json({ success: true, answer: result.message, ...result });
}));
export default router;

import { Router } from 'express';
import mongoose from 'mongoose';
import AssistantConversation from '../models/AssistantConversation.js';
import Product from '../models/Product.js';
import SavedBuild from '../models/SavedBuild.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import {
  assertAssistantBody,
  parseAssistantBuildInput,
  validateAssistantBudget,
  validateComparisonIds,
  validateAssistantPreferences,
  validateSavedBuildName,
} from '../utils/assistantValidation.js';
import {
  ASSISTANT_SUGGESTIONS,
  buildPcConfiguration,
  compareCatalogProducts,
  recommendCatalogProducts,
  toAssistantProduct,
} from '../utils/assistantEngine.js';
import {
  MAX_ASSISTANT_CONVERSATIONS,
  MAX_SAVED_BUILDS,
  persistAssistantTurn,
} from '../utils/assistantPersistence.js';

const router = Router();
const PRODUCT_FIELDS = 'name slug brand category price regularPrice oldPrice discountPercent isOnSale stock stockStatus imageUrl imageStatus summary description specs active priceIsEstimate stockIsDemo';

router.get('/suggestions', (_req, res) => {
  res.json({ success: true, suggestions: ASSISTANT_SUGGESTIONS });
});

router.get('/products', asyncHandler(async (req, res) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (query.length < 2 || query.length > 80) {
    throw new HttpError(400, 'ძიების ტექსტი უნდა იყოს 2–80 სიმბოლოს ფარგლებში.');
  }
  const terms = query.split(/\s+/);
  if (terms.length > 8) throw new HttpError(400, 'ძიება მაქსიმუმ 8 სიტყვას უნდა შეიცავდეს.');
  const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = {
    active: true,
    $and: terms.map(term => {
      const regex = new RegExp(escapeRegex(term), 'i');
      return { $or: [{ name: regex }, { brand: regex }, { category: regex }] };
    }),
  };
  const products = await Product.find(filter).sort({ name: 1 }).limit(60).select(PRODUCT_FIELDS).lean();
  res.json({ success: true, items: products.map(toAssistantProduct) });
}));

router.get('/conversations', requireAuth, asyncHandler(async (req, res) => {
  const items = await AssistantConversation.find({ owner: req.user._id })
    .select('_id title preview messageCount createdAt updatedAt')
    .sort({ updatedAt: -1 })
    .limit(MAX_ASSISTANT_CONVERSATIONS)
    .lean();
  res.json({ success: true, items: items.map(({ _id, ...item }) => ({ id: _id, ...item })) });
}));

router.get('/conversations/:id', requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'ჩატის ID არასწორია.');
  const conversation = await AssistantConversation.findOne({ _id: req.params.id, owner: req.user._id }).lean();
  if (!conversation) throw new HttpError(404, 'ჩატი ვერ მოიძებნა.');
  res.json({
    success: true,
    conversation: {
      id: conversation._id,
      title: conversation.title,
      messages: conversation.messages,
      createdAt: conversation.createdAt,
      updatedAt: conversation.updatedAt,
    },
  });
}));

router.delete('/conversations/:id', requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'ჩატის ID არასწორია.');
  const deleted = await AssistantConversation.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!deleted) throw new HttpError(404, 'ჩატი ვერ მოიძებნა.');
  res.json({ success: true, message: 'ჩატის ისტორია წაიშალა.' });
}));

router.get('/saved-builds', requireAuth, asyncHandler(async (req, res) => {
  const items = await SavedBuild.find({ owner: req.user._id })
    .sort({ updatedAt: -1 })
    .limit(MAX_SAVED_BUILDS)
    .lean();
  res.json({
    success: true,
    items: items.map(({ _id, owner, ...item }) => ({ id: _id, ...item })),
  });
}));

router.post('/saved-builds', requireAuth, asyncHandler(async (req, res) => {
  assertAssistantBody(req.body);
  validateSavedBuildName(req.body.name);
  const input = parseAssistantBuildInput(req.body);
  const count = await SavedBuild.countDocuments({ owner: req.user._id });
  if (count >= MAX_SAVED_BUILDS) {
    throw new HttpError(409, 'შენახული Build-ების ლიმიტი ამოიწურა. წაშალე ძველი Build გასაგრძელებლად.');
  }

  const products = await Product.find({ active: true }).select(PRODUCT_FIELDS).lean();
  const result = buildPcConfiguration(products, input);
  if (result.status !== 'ready') throw new HttpError(422, result.message || 'ამ მონაცემებით Build ვერ შეინახება.');
  const requestedName = typeof req.body.name === 'string'
    ? req.body.name.replace(/[\u0000-\u001f<>]/g, '').trim()
    : '';
  const name = requestedName || `${input.useCase} PC · ${input.budget} ₾`;
  const savedBuild = await SavedBuild.create({
    owner: req.user._id,
    name,
    input,
    configuration: result.configuration,
  });
  res.status(201).json({
    success: true,
    build: {
      id: savedBuild._id,
      name: savedBuild.name,
      input: savedBuild.input,
      configuration: savedBuild.configuration,
      createdAt: savedBuild.createdAt,
      updatedAt: savedBuild.updatedAt,
    },
  });
}));

router.delete('/saved-builds/:id', requireAuth, asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Build-ის ID არასწორია.');
  const deleted = await SavedBuild.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
  if (!deleted) throw new HttpError(404, 'შენახული Build ვერ მოიძებნა.');
  res.json({ success: true, message: 'Build წაიშალა.' });
}));

router.post('/recommend', optionalAuth, asyncHandler(async (req, res) => {
  assertAssistantBody(req.body);
  const { message = '' } = req.body;
  if (typeof message !== 'string' || message.length > 1000) {
    throw new HttpError(400, 'შეკითხვა ტექსტი უნდა იყოს და მაქსიმუმ 1000 სიმბოლოს შეიცავდეს.');
  }
  validateAssistantBudget(req.body.budget);
  validateAssistantPreferences(req.body);
  if (req.body.conversationId !== undefined && !req.user) throw new HttpError(401, 'ისტორიის შესანახად ავტორიზაცია საჭიროა.');

  const products = await Product.find({ active: true })
    .select(PRODUCT_FIELDS)
    .lean();
  const result = recommendCatalogProducts(products, req.body);
  const response = { success: true, ...result };
  if (req.user) {
    const userText = message.trim()
      || [req.body.category, req.body.brand, req.body.budget].filter(Boolean).join(' ')
      || 'პროდუქტის რეკომენდაცია';
    response.conversationId = await persistAssistantTurn({
      owner: req.user._id,
      conversationId: req.body.conversationId,
      userText,
      answer: result.message,
      result,
    });
  }
  res.json(response);
}));

router.post('/build', optionalAuth, asyncHandler(async (req, res) => {
  assertAssistantBody(req.body);
  const input = parseAssistantBuildInput(req.body);
  if (req.body.conversationId !== undefined && !req.user) throw new HttpError(401, 'ისტორიის შესანახად ავტორიზაცია საჭიროა.');
  const products = await Product.find({ active: true })
    .select(PRODUCT_FIELDS)
    .lean();
  const result = { ...buildPcConfiguration(products, input), buildInput: input };
  const response = { success: true, ...result };
  if (req.user) {
    response.conversationId = await persistAssistantTurn({
      owner: req.user._id,
      conversationId: req.body.conversationId,
      userText: `PC Build: ${input.budget} GEL, ${input.useCase}`,
      answer: result.message,
      result,
    });
  }
  res.json(response);
}));

router.post('/compare', optionalAuth, asyncHandler(async (req, res) => {
  assertAssistantBody(req.body);
  const ids = validateComparisonIds(req.body.productIds);
  if (req.body.conversationId !== undefined && !req.user) throw new HttpError(401, 'ისტორიის შესანახად ავტორიზაცია საჭიროა.');

  const products = await Product.find({ _id: { $in: ids }, active: true })
    .select(PRODUCT_FIELDS)
    .lean();
  if (products.length !== ids.length) {
    throw new HttpError(404, 'ერთი ან მეტი აქტიური პროდუქტი ვერ მოიძებნა.');
  }
  const result = compareCatalogProducts(products);
  const response = { success: true, ...result };
  if (req.user) {
    response.conversationId = await persistAssistantTurn({
      owner: req.user._id,
      conversationId: req.body.conversationId,
      userText: `შედარება: ${ids.length} პროდუქტი`,
      answer: result.message,
      result,
    });
  }
  res.json(response);
}));

export default router;

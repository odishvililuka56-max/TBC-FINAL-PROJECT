import { createHash } from 'node:crypto';
import { Router } from 'express';
import mongoose from 'mongoose';
import { body, param, validationResult } from 'express-validator';
import Order, { ORDER_STATUSES } from '../models/Order.js';
import Product from '../models/Product.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

const router = Router();
const paymentMethods = ['cash_on_delivery', 'bank_transfer'];
router.use(requireAuth);

function assertValidRequest(req) {
  if (!validationResult(req).isEmpty()) {
    throw new HttpError(400, 'შეკვეთის ფორმა სრულად და სწორად შეავსეთ.');
  }
}

function publicOrder(order) {
  const result = order.toObject ? order.toObject() : { ...order };
  delete result.idempotencyKey;
  delete result.requestHash;
  if (result.status === 'completed') result.status = 'delivered';
  return result;
}

function supportsTransactions() {
  const topology = mongoose.connection.client?.topology?.description?.type;
  return ['ReplicaSetWithPrimary', 'Sharded', 'LoadBalanced'].includes(topology);
}

async function changeProductStock(productId, delta, session = null, requireActive = false) {
  const filter = { _id: productId };
  if (delta < 0) {
    filter.stock = { $gte: Math.abs(delta) };
    if (requireActive) filter.active = true;
  }
  const result = await Product.updateOne(filter, [
    { $set: { stock: { $add: [{ $ifNull: ['$stock', 0] }, delta] } } },
    { $set: { stockStatus: { $cond: [{ $gt: ['$stock', 0] }, 'in-stock', 'out-of-stock'] } } },
  ], session ? { session } : {});
  return result.modifiedCount === 1;
}

async function restoreReservations(reserved) {
  for (const item of [...reserved].reverse()) {
    if (!await changeProductStock(item.product, item.quantity)) {
      console.error('Order stock reservation rollback failed.');
      throw new HttpError(500, 'შეკვეთის შენახვა ვერ მოხერხდა და მარაგის აღდგენა საჭიროებს შემოწმებას.');
    }
  }
}

function normalizeCustomer(customer) {
  return {
    name: customer.name.trim(),
    phone: customer.phone.trim(),
    email: customer.email.trim().toLowerCase(),
    address: customer.address.trim(),
    city: customer.city.trim(),
  };
}

function normalizeItems(inputItems) {
  const quantities = new Map();
  for (const item of inputItems) {
    const productId = String(item.productId);
    const quantity = Number(item.quantity);
    const total = (quantities.get(productId) || 0) + quantity;
    if (total > 20) throw new HttpError(400, 'ერთი პროდუქტის მაქსიმალური რაოდენობაა 20.');
    quantities.set(productId, total);
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

function orderRequestHash({ items, customer, paymentMethod, note }) {
  const canonical = {
    items: [...items].sort((a, b) => a.productId.localeCompare(b.productId)),
    customer,
    paymentMethod,
    note,
  };
  return createHash('sha256').update(JSON.stringify(canonical)).digest('hex');
}

async function findExistingOrder(userId, idempotencyKey, requestHash) {
  const existing = await Order.findOne({ user: userId, idempotencyKey }).select('+requestHash').lean();
  if (!existing) return null;
  if (existing.requestHash !== requestHash) {
    throw new HttpError(409, 'ეს შეკვეთის მოთხოვნის გასაღები უკვე გამოყენებულია სხვა მონაცემებით.');
  }
  return existing;
}

async function fetchOrderItems(requestedItems, session = null) {
  const ids = requestedItems.map(item => item.productId);
  let query = Product.find({ _id: { $in: ids }, active: true })
    .select('name brand imageUrl price stock')
    .lean();
  if (session) query = query.session(session);
  const products = await query;
  const byId = new Map(products.map(product => [product._id.toString(), product]));

  return requestedItems.map(item => {
    const product = byId.get(item.productId);
    if (!product) throw new HttpError(400, 'ერთი პროდუქტი აღარ არის ხელმისაწვდომი.');
    if (product.stock < item.quantity) {
      throw new HttpError(409, `${product.name}: მარაგში საკმარისი რაოდენობა არ არის.`);
    }
    return {
      product: product._id,
      name: product.name,
      brand: product.brand,
      imageUrl: product.imageUrl,
      quantity: item.quantity,
      unitPrice: product.price,
    };
  });
}

function makeOrderData({ userId, items, customer, paymentMethod, note, idempotencyKey, requestHash }) {
  const subtotal = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  const deliveryFee = subtotal >= 200 ? 0 : 8;
  return {
    user: userId,
    items,
    customer,
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
    paymentMethod,
    note,
    idempotencyKey,
    requestHash,
  };
}

async function createTransactionalOrder({ userId, requestedItems, customer, paymentMethod, note, idempotencyKey, requestHash }) {
  const session = await mongoose.startSession();
  let order;
  try {
    await session.withTransaction(async () => {
      const items = await fetchOrderItems(requestedItems, session);
      for (const item of items) {
        if (!await changeProductStock(item.product, -item.quantity, session, true)) {
          throw new HttpError(409, `${item.name}: მარაგი შეკვეთის დროს შეიცვალა. განაახლე კალათა.`);
        }
      }
      [order] = await Order.create([
        makeOrderData({ userId, items, customer, paymentMethod, note, idempotencyKey, requestHash }),
      ], { session });
    });
    return order;
  } finally {
    await session.endSession();
  }
}

async function createOrderWithCompensation({ userId, requestedItems, customer, paymentMethod, note, idempotencyKey, requestHash }) {
  const items = await fetchOrderItems(requestedItems);
  const reserved = [];
  try {
    for (const item of items) {
      if (!await changeProductStock(item.product, -item.quantity, null, true)) {
        throw new HttpError(409, `${item.name}: მარაგი შეკვეთის დროს შეიცვალა. განაახლე კალათა.`);
      }
      reserved.push(item);
    }
    return await Order.create(makeOrderData({ userId, items, customer, paymentMethod, note, idempotencyKey, requestHash }));
  } catch (error) {
    await restoreReservations(reserved);
    throw error;
  }
}

function sendOrderResponse(res, order, status = 200) {
  const result = publicOrder(order);
  res.status(status).json({
    success: true,
    order: result,
    orderId: result._id,
    confirmation: { orderId: result._id, status: result.status, total: result.total, createdAt: result.createdAt },
  });
}

async function restoreCancelledOrderStock(order) {
  const restored = [];
  try {
    for (const item of order.items) {
      if (!await changeProductStock(item.product, item.quantity)) {
        throw new HttpError(409, 'შეკვეთის პროდუქტი ვერ მოიძებნა; მარაგის აღდგენა ვერ მოხერხდა.');
      }
      restored.push(item);
    }
  } catch (error) {
    let rollbackFailed = false;
    for (const item of [...restored].reverse()) {
      try {
        if (!await changeProductStock(item.product, -item.quantity)) rollbackFailed = true;
      } catch {
        rollbackFailed = true;
      }
    }
    const statusReverted = await Order.updateOne(
      { _id: order._id, status: 'cancelled' },
      { $set: { status: order.status } },
    );
    if (rollbackFailed || statusReverted.modifiedCount !== 1) {
      console.error('Order cancellation stock rollback failed.');
      throw new HttpError(500, 'შეკვეთის გაუქმებისას მარაგის აღდგენა საჭიროებს შემოწმებას.');
    }
    throw error;
  }
}

const orderValidation = [
  body('idempotencyKey').isUUID(),
  body('items').isArray({ min: 1, max: 30 }),
  body('items.*.productId').isMongoId(),
  body('items.*.quantity').isInt({ min: 1, max: 20 }).toInt(),
  body('customer.name').trim().isLength({ min: 2, max: 80 }),
  body('customer.phone').trim().isLength({ min: 6, max: 30 }),
  body('customer.email').trim().isEmail().isLength({ max: 254 }),
  body('customer.address').trim().isLength({ min: 5, max: 200 }),
  body('customer.city').trim().isLength({ min: 2, max: 80 }),
  body('paymentMethod').optional().isIn(paymentMethods),
  body('note').optional({ values: 'falsy' }).isString().isLength({ max: 500 }),
];

router.post('/', orderValidation, asyncHandler(async (req, res) => {
  assertValidRequest(req);
  const requestedItems = normalizeItems(req.body.items);
  const customer = normalizeCustomer(req.body.customer);
  const paymentMethod = req.body.paymentMethod || 'cash_on_delivery';
  const note = typeof req.body.note === 'string' ? req.body.note.trim() : '';
  const idempotencyKey = req.body.idempotencyKey;
  const requestHash = orderRequestHash({ items: requestedItems, customer, paymentMethod, note });

  const existing = await findExistingOrder(req.user._id, idempotencyKey, requestHash);
  if (existing) return sendOrderResponse(res, existing);

  try {
    const payload = {
      userId: req.user._id,
      requestedItems,
      customer,
      paymentMethod,
      note,
      idempotencyKey,
      requestHash,
    };
    const order = supportsTransactions()
      ? await createTransactionalOrder(payload)
      : await createOrderWithCompensation(payload);
    return sendOrderResponse(res, order, 201);
  } catch (error) {
    if (error.code === 11000) {
      const duplicate = await findExistingOrder(req.user._id, idempotencyKey, requestHash);
      if (duplicate) return sendOrderResponse(res, duplicate);
    }
    throw error;
  }
}));

router.get('/my', asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).lean();
  res.json({ success: true, items: orders.map(publicOrder) });
}));

router.get('/admin/all', requireAdmin, asyncHandler(async (req, res) => {
  const { status, from, to } = req.query;
  const filter = {};
  if (status && status !== 'all') {
    if (!ORDER_STATUSES.includes(String(status))) throw new HttpError(400, 'შეკვეთის სტატუსის ფილტრი არასწორია.');
    filter.status = status === 'delivered' ? { $in: ['delivered', 'completed'] } : status;
  }
  const dateFilter = {};
  const parseDate = value => {
    if (!value) return null;
    const text = String(value);
    const date = new Date(`${text}T00:00:00.000Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== text) {
      throw new HttpError(400, 'თარიღის ფილტრი არასწორია.');
    }
    return date;
  };
  const start = parseDate(from);
  const end = parseDate(to);
  if (start && end && start > end) throw new HttpError(400, 'დაწყების თარიღი დასრულების თარიღზე გვიან ვერ იქნება.');
  if (start) dateFilter.$gte = start;
  if (end) {
    const endExclusive = new Date(end);
    endExclusive.setUTCDate(endExclusive.getUTCDate() + 1);
    dateFilter.$lt = endExclusive;
  }
  if (Object.keys(dateFilter).length) filter.createdAt = dateFilter;
  const orders = await Order.find(filter).populate('user', 'name email').sort({ createdAt: -1 }).lean();
  res.json({ success: true, items: orders.map(publicOrder) });
}));

router.patch('/:id/status', requireAdmin, [
  param('id').isMongoId(),
  body('status').isIn([...ORDER_STATUSES, 'accepted']),
], asyncHandler(async (req, res) => {
  assertValidRequest(req);
  const order = await Order.findById(req.params.id);
  if (!order) throw new HttpError(404, 'შეკვეთა ვერ მოიძებნა.');
  const nextStatus = req.body.status === 'accepted' ? 'confirmed' : req.body.status;

  if (req.body.status === 'accepted') {
    await Order.deleteOne({ _id: order._id });
    return res.json({ success: true, message: 'შეკვეთა მიღებულად დადასტურდა და წაიშალა.' });
  }

  if (req.body.status === 'cancelled') {
    await restoreCancelledOrderStock(order);
    await Order.deleteOne({ _id: order._id });
    return res.json({ success: true, message: 'შეკვეთა გაუქმდა და წაიშალა.' });
  }
  if (order.status === 'cancelled') {
    if (nextStatus !== 'cancelled') throw new HttpError(409, 'გაუქმებული შეკვეთის ხელახლა გააქტიურება შეუძლებელია; შექმენი ახალი შეკვეთა.');
    return sendOrderResponse(res, order);
  }

  if (nextStatus === 'cancelled') {
    if (supportsTransactions()) {
      const session = await mongoose.startSession();
      let updated;
      try {
        await session.withTransaction(async () => {
          const current = await Order.findById(req.params.id).session(session);
          if (!current) throw new HttpError(404, 'შეკვეთა ვერ მოიძებნა.');
          if (current.status === 'cancelled') {
            updated = current;
            return;
          }
          const claimed = await Order.findOneAndUpdate(
            { _id: current._id, status: current.status },
            { $set: { status: 'cancelled' } },
            { new: true, runValidators: true, session },
          );
          if (!claimed) throw new HttpError(409, 'შეკვეთის სტატუსი განახლდა. განაახლე გვერდი.');
          for (const item of claimed.items) {
            if (!await changeProductStock(item.product, item.quantity, session)) {
              throw new HttpError(409, 'შეკვეთის პროდუქტი ვერ მოიძებნა; მარაგის აღდგენა ვერ მოხერხდა.');
            }
          }
          updated = claimed;
        });
      } finally {
        await session.endSession();
      }
      return sendOrderResponse(res, updated);
    }

    const claimed = await Order.findOneAndUpdate(
      { _id: order._id, status: order.status },
      { $set: { status: 'cancelled' } },
      { new: true, runValidators: true },
    );
    if (!claimed) throw new HttpError(409, 'შეკვეთის სტატუსი განახლდა. განაახლე გვერდი.');
    await restoreCancelledOrderStock({ ...claimed.toObject(), status: order.status });
    const updated = await Order.findById(order._id);
    return sendOrderResponse(res, updated);
  }

  const updated = await Order.findOneAndUpdate(
    { _id: order._id, status: order.status },
    { $set: { status: nextStatus === 'delivered' && order.status === 'completed' ? 'delivered' : nextStatus } },
    { new: true, runValidators: true },
  );
  if (!updated) throw new HttpError(409, 'შეკვეთის სტატუსი განახლდა. განაახლე გვერდი.');
  return sendOrderResponse(res, updated);
}));

export default router;

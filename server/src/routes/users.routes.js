import { Router } from 'express';
import { timingSafeEqual } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, param, validationResult } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import User from '../models/User.js';
import Order from '../models/Order.js';
import AssistantConversation from '../models/AssistantConversation.js';
import SavedBuild from '../models/SavedBuild.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import {
  contactVerificationLifetimeMs,
  createContactVerificationCode,
  hashContactVerificationCode,
  isContactVerificationConfigured,
  maskContactDestination,
  maxContactVerificationAttempts,
  sendContactVerificationCode,
} from '../utils/contactVerification.js';

const router = Router();
const cookieName = process.env.COOKIE_NAME || 'pc_shop_token';
const contactChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 3,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: req => req.user._id.toString(),
  message: { success: false, message: 'ძალიან ბევრი კოდის მოთხოვნაა. სცადეთ მოგვიანებით.' },
});
const contactVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  keyGenerator: req => req.user._id.toString(),
  message: { success: false, message: 'ძალიან ბევრი მცდელობაა. სცადეთ მოგვიანებით.' },
});
const safeUser = user => ({
  id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone || '',
  location: user.location || '',
  role: user.role,
});
const findContactChangeUser = id => User.findById(id).select('+pendingContactChange');
const contactVerificationUnavailable = field => new HttpError(503, field === 'email'
  ? 'ელფოსტის გაგზავნის სერვისი დროებით მიუწვდომელია. შეამოწმეთ SMTP კონფიგურაცია.'
  : 'კოდის გასაგზავნად საჭიროა Twilio-ის ან ანგარიშთან დაკავშირებული ელფოსტის გამართული კონფიგურაცია.');

async function deliverContactVerificationCode(user, field, value) {
  if (!isContactVerificationConfigured(field, user.email)) throw contactVerificationUnavailable(field);

  const code = createContactVerificationCode();
  const codeHash = hashContactVerificationCode(code);
  user.pendingContactChange = {
    field,
    value,
    codeHash,
    expiresAt: new Date(Date.now() + contactVerificationLifetimeMs),
    attempts: 0,
    deliveryChannel: field === 'email' ? 'email' : 'sms',
    deliveryDestination: value,
  };
  await user.save();

  try {
    const delivery = await sendContactVerificationCode({
      field,
      value,
      code,
      fallbackEmail: field === 'phone' ? user.email : undefined,
    });
    user.pendingContactChange.deliveryChannel = delivery.channel;
    user.pendingContactChange.deliveryDestination = delivery.destination;
    await user.save();
  } catch (error) {
    await User.updateOne(
      { _id: user._id, 'pendingContactChange.codeHash': codeHash },
      { $set: { pendingContactChange: null } },
    );
    console.error('Contact verification delivery failed.', { field, message: error.message });
    throw new HttpError(502, 'კოდის გაგზავნა ვერ მოხერხდა. სცადეთ მოგვიანებით.');
  }

  return {
    field,
    deliveryChannel: user.pendingContactChange.deliveryChannel,
    destination: maskContactDestination(
      user.pendingContactChange.deliveryChannel === 'email' ? 'email' : 'phone',
      user.pendingContactChange.deliveryDestination,
    ),
    expiresAt: user.pendingContactChange.expiresAt,
  };
}

function setSessionCookie(res, user) {
  const token = jwt.sign(
    { sub: user._id.toString(), role: user.role, tokenVersion: user.tokenVersion ?? 0 },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
  res.cookie(cookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

router.get('/admin/all', requireAuth, requireAdmin, asyncHandler(async (_req, res) => {
  const items = await User.find().select('_id name email phone location role isActive lastLoginAt createdAt updatedAt').sort({ createdAt: -1 }).lean();
  res.json({ success: true, items, total: items.length });
}));

router.put('/me', requireAuth, [
  body('name').optional().trim().isLength({ min: 2, max: 80 }),
  body('email').optional().trim().isEmail().isLength({ max: 254 }),
  body('phone').optional().isString().isLength({ max: 30 }),
  body('location').optional().isString().isLength({ max: 200 }),
  body('currentPassword').optional().isString().isLength({ max: 128 }),
  body('newPassword').optional().isString().isLength({ min: 8, max: 128 }),
], asyncHandler(async (req, res) => {
  if (!validationResult(req).isEmpty()) throw new HttpError(400, 'შეამოწმეთ შეყვანილი მონაცემები.');

  const user = await User.findById(req.user._id).select('+passwordHash +tokenVersion');
  if (!user) throw new HttpError(404, 'მომხმარებელი ვერ მოიძებნა.');

  if (Object.hasOwn(req.body, 'name') && typeof req.body.name === 'string') user.name = req.body.name.trim();
  if (Object.hasOwn(req.body, 'email') && typeof req.body.email === 'string') {
    const email = req.body.email.trim().toLowerCase();
    if (email !== user.email) throw new HttpError(400, 'ელფოსტის შესაცვლელად მოითხოვეთ დადასტურების კოდი.');
  }
  if (Object.hasOwn(req.body, 'phone') && typeof req.body.phone === 'string') {
    const phone = req.body.phone.trim();
    if (phone && phone !== user.phone) throw new HttpError(400, 'ნომრის შესაცვლელად მოითხოვეთ დადასტურების კოდი.');
    if (!phone) user.phone = '';
  }
  if (Object.hasOwn(req.body, 'location') && typeof req.body.location === 'string') user.location = req.body.location.trim();

  if (req.body.newPassword) {
    if (!req.body.currentPassword) throw new HttpError(400, 'პაროლის შეცვლისთვის მიუთითეთ მიმდინარე პაროლი.');
    if (!(await bcrypt.compare(req.body.currentPassword, user.passwordHash))) {
      throw new HttpError(400, 'მიმდინარე პაროლი არასწორია.');
    }
    user.passwordHash = await bcrypt.hash(req.body.newPassword, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1;
  }

  await user.save();
  setSessionCookie(res, user);
  res.json({
    success: true,
    message: 'პროფილი წარმატებით განახლდა.',
    user: { id: user._id, name: user.name, email: user.email, phone: user.phone || '', location: user.location || '', role: user.role },
  });
}));

router.post('/me/contact-change', requireAuth, contactChangeLimiter, [
  body('field').isIn(['email', 'phone']),
  body('value').if((value, { req }) => req.body.field === 'email').trim().isEmail().isLength({ max: 254 }),
  body('value').if((value, { req }) => req.body.field === 'phone').trim().matches(/^\+[1-9]\d{7,14}$/),
], asyncHandler(async (req, res) => {
  if (!validationResult(req).isEmpty()) throw new HttpError(400, 'შეამოწმეთ შეყვანილი მონაცემები.');
  const user = await findContactChangeUser(req.user._id);
  if (!user) throw new HttpError(404, 'მომხმარებელი ვერ მოიძებნა.');

  const { field } = req.body;
  const value = field === 'email' ? req.body.value.toLowerCase().trim() : req.body.value.trim();
  if (value === user[field]) throw new HttpError(400, 'შეყვანილი მონაცემი უკვე გამოყენებულია ანგარიშზე.');
  if (field === 'email' && await User.exists({ email: value, _id: { $ne: user._id } })) {
    throw new HttpError(409, 'ამ ელფოსტით ანგარიში უკვე არსებობს.');
  }

  const challenge = await deliverContactVerificationCode(user, field, value);
  res.json({ success: true, message: 'დადასტურების კოდი გაიგზავნა.', ...challenge });
}));

router.get('/me/contact-change', requireAuth, asyncHandler(async (req, res) => {
  const user = await findContactChangeUser(req.user._id);
  const pending = user?.pendingContactChange;
  if (!user || !pending) throw new HttpError(404, 'დადასტურების მოთხოვნა ვერ მოიძებნა.');
  if (pending.expiresAt <= new Date()) {
    user.pendingContactChange = null;
    await user.save();
    throw new HttpError(410, 'კოდის ვადა ამოიწურა. მოითხოვეთ ახალი კოდი.');
  }
  res.json({
    success: true,
    field: pending.field,
    deliveryChannel: pending.deliveryChannel,
    destination: maskContactDestination(pending.deliveryChannel === 'email' ? 'email' : 'phone', pending.deliveryDestination),
    expiresAt: pending.expiresAt,
  });
}));

router.post('/me/contact-change/resend', requireAuth, contactChangeLimiter, asyncHandler(async (req, res) => {
  const user = await findContactChangeUser(req.user._id);
  const pending = user?.pendingContactChange;
  if (!user || !pending) throw new HttpError(404, 'დადასტურების მოთხოვნა ვერ მოიძებნა.');
  if (pending.expiresAt <= new Date()) {
    user.pendingContactChange = null;
    await user.save();
    throw new HttpError(410, 'კოდის ვადა ამოიწურა. დაიწყეთ ცვლილება თავიდან.');
  }
  const challenge = await deliverContactVerificationCode(user, pending.field, pending.value);
  res.json({ success: true, message: 'ახალი კოდი გაიგზავნა.', ...challenge });
}));

router.post('/me/contact-change/verify', requireAuth, contactVerifyLimiter, [
  body('code').isString().matches(/^\d{6}$/),
], asyncHandler(async (req, res) => {
  if (!validationResult(req).isEmpty()) throw new HttpError(400, 'შეიყვანეთ 6-ნიშნა კოდი.');
  const user = await findContactChangeUser(req.user._id);
  const pending = user?.pendingContactChange;
  if (!user || !pending) throw new HttpError(404, 'დადასტურების მოთხოვნა ვერ მოიძებნა.');
  if (pending.expiresAt <= new Date()) {
    user.pendingContactChange = null;
    await user.save();
    throw new HttpError(410, 'კოდის ვადა ამოიწურა. მოითხოვეთ ახალი კოდი.');
  }

  const codeHash = hashContactVerificationCode(req.body.code);
  const isMatchingCode = timingSafeEqual(Buffer.from(codeHash, 'hex'), Buffer.from(pending.codeHash, 'hex'));
  if (!isMatchingCode) {
    const updatedUser = await User.findOneAndUpdate(
      {
        _id: user._id,
        'pendingContactChange.codeHash': pending.codeHash,
        'pendingContactChange.expiresAt': { $gt: new Date() },
        'pendingContactChange.attempts': { $lt: maxContactVerificationAttempts },
      },
      { $inc: { 'pendingContactChange.attempts': 1 } },
      { new: true },
    ).select('+pendingContactChange');
    if (!updatedUser) throw new HttpError(400, 'კოდი არასწორია ან ვადა გაუვიდა.');
    if (updatedUser.pendingContactChange.attempts >= maxContactVerificationAttempts) {
      await User.updateOne(
        { _id: user._id, 'pendingContactChange.codeHash': pending.codeHash },
        { $set: { pendingContactChange: null } },
      );
      throw new HttpError(429, 'მცდელობების ლიმიტი ამოიწურა. მოითხოვეთ ახალი კოდი.');
    }
    throw new HttpError(400, 'კოდი არასწორია.');
  }

  const { field, value } = pending;
  if (field === 'email' && await User.exists({ email: value, _id: { $ne: user._id } })) {
    throw new HttpError(409, 'ამ ელფოსტით ანგარიში უკვე არსებობს.');
  }
  const verifiedUser = await User.findOneAndUpdate(
    {
      _id: user._id,
      'pendingContactChange.codeHash': pending.codeHash,
      'pendingContactChange.expiresAt': { $gt: new Date() },
      'pendingContactChange.attempts': { $lt: maxContactVerificationAttempts },
    },
    { $set: { [field]: value, pendingContactChange: null } },
    { new: true, runValidators: true },
  );
  if (!verifiedUser) throw new HttpError(400, 'კოდი არასწორია ან ვადა გაუვიდა.');
  res.json({
    success: true,
    message: 'საკონტაქტო მონაცემი წარმატებით შეიცვალა.',
    user: safeUser(verifiedUser),
  });
}));

router.delete('/admin/:id', requireAuth, requireAdmin, [
  param('id').isMongoId(),
], asyncHandler(async (req, res) => {
  if (!validationResult(req).isEmpty()) throw new HttpError(400, 'მომხმარებლის ID არასწორია.');
  if (req.user._id.toString() === req.params.id) {
    throw new HttpError(400, 'საკუთარ ადმინისტრატორის ანგარიშს ვერ წაშლი.');
  }
  const user = await User.findById(req.params.id);
  if (!user) throw new HttpError(404, 'მომხმარებელი ვერ მოიძებნა.');
  await Promise.all([
    Order.deleteMany({ user: user._id }),
    AssistantConversation.deleteMany({ owner: user._id }),
    SavedBuild.deleteMany({ owner: user._id }),
  ]);
  await User.deleteOne({ _id: user._id });
  res.json({ success: true, message: 'მომხმარებელი და მასთან დაკავშირებული მონაცემები წაიშალა.' });
}));
export default router;

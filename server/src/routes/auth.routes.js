import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import { rateLimit } from 'express-rate-limit';
import { createHash, randomBytes } from 'node:crypto';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';
import { requireAuth } from '../middleware/auth.js';
import { isEmailConfigured, sendPasswordResetEmail } from '../utils/email.js';

const router = Router();
const cookieName = process.env.COOKIE_NAME || 'pc_shop_token';
const cookieOptions = () => ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', maxAge: 7 * 24 * 60 * 60 * 1000, path: '/' });
const setToken = (res, user) => {
  const token = jwt.sign({ sub: user._id.toString(), role: user.role, tokenVersion: user.tokenVersion ?? 0 }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN || '7d' });
  res.cookie(cookieName, token, cookieOptions());
};
const safeUser = user => ({ id: user._id, name: user.name, email: user.email, phone: user.phone || '', location: user.location || '', role: user.role });
const validate = (req, includeDetails = true) => { const result = validationResult(req); if (!result.isEmpty()) throw new HttpError(400, 'შეამოწმეთ შეყვანილი მონაცემები.', includeDetails ? result.array() : null); };
const createPasswordResetLimiter = () => rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false, message: { success: false, message: 'ძალიან ბევრი მცდელობაა. სცადეთ მოგვიანებით.' } });
const forgotPasswordLimiter = createPasswordResetLimiter();
const resetPasswordLimiter = createPasswordResetLimiter();
const hashResetToken = token => createHash('sha256').update(token).digest('hex');
const passwordResetUnavailable = () => new HttpError(503, process.env.NODE_ENV === 'production'
  ? 'პაროლის აღდგენის სერვისი დროებით მიუწვდომელია.'
  : 'Email is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, EMAIL_FROM, and APP_URL in server/.env.');

router.post('/register', [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('სახელი უნდა შეიცავდეს მინიმუმ 2 სიმბოლოს.'),
  body('email').trim().isEmail().withMessage('შეიყვანეთ სწორი ელფოსტა.'),
  body('password').isLength({ min: 8 }).withMessage('პაროლი უნდა შეიცავდეს მინიმუმ 8 სიმბოლოს.'),
], asyncHandler(async (req, res) => {
  validate(req);
  const name = req.body.name.trim();
  const email = req.body.email.toLowerCase().trim();
  if (await User.exists({ email })) throw new HttpError(409, 'ამ ელფოსტით ანგარიში უკვე არსებობს.');
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.create({
    name,
    email,
    phone: typeof req.body.phone === 'string' ? req.body.phone.trim() : '',
    location: typeof req.body.location === 'string' ? req.body.location.trim() : '',
    passwordHash,
  });
  setToken(res, user);
  res.status(201).json({ success: true, user: safeUser(user) });
}));

router.post('/login', [body('email').trim().isEmail().withMessage('შეიყვანეთ სწორი ელფოსტა.'), body('password').notEmpty().withMessage('შეიყვანეთ პაროლი.')], asyncHandler(async (req, res) => {
  validate(req);
  const user = await User.findOne({ email: req.body.email.toLowerCase().trim() }).select('+passwordHash +tokenVersion');
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) throw new HttpError(401, 'ელფოსტა ან პაროლი არასწორია.');
  user.lastLoginAt = new Date();
  await user.save();
  setToken(res, user);
  res.json({ success: true, user: safeUser(user) });
}));

router.post('/forgot-password', forgotPasswordLimiter, [
  body('email').trim().isEmail().withMessage('შეიყვანეთ სწორი ელფოსტა.'),
], asyncHandler(async (req, res) => {
  validate(req);
  if (!isEmailConfigured()) throw passwordResetUnavailable();
  const user = await User.findOne({ email: req.body.email.toLowerCase().trim() });
  if (user) {
    const resetToken = randomBytes(32).toString('hex');
    user.resetPasswordToken = hashResetToken(resetToken);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();
    void sendPasswordResetEmail({ email: user.email, name: user.name, token: resetToken })
      .catch(() => console.error('Password reset email delivery failed.'));
  }
  res.json({ success: true, message: 'თუ ამ ელფოსტით ანგარიში არსებობს, პაროლის აღდგენის მოთხოვნა მიღებულია.' });
}));

router.post('/reset-password/:token', resetPasswordLimiter, [
  body('password').isString().isLength({ min: 8, max: 128 }).withMessage('პაროლი უნდა შეიცავდეს 8-დან 128 სიმბოლომდე.'),
], asyncHandler(async (req, res) => {
  validate(req, false);
  if (!/^[a-f0-9]{64}$/i.test(req.params.token)) throw new HttpError(400, 'ბმული არასწორია ან ვადა გაუვიდა. მოითხოვეთ ახალი ბმული.');
  const passwordHash = await bcrypt.hash(req.body.password, 12);
  const user = await User.findOneAndUpdate(
    { resetPasswordToken: hashResetToken(req.params.token), resetPasswordExpires: { $gt: new Date() } },
    { $set: { passwordHash }, $unset: { resetPasswordToken: 1, resetPasswordExpires: 1 }, $inc: { tokenVersion: 1 } },
    { new: false, runValidators: true },
  );
  if (!user) throw new HttpError(400, 'ბმული არასწორია ან ვადა გაუვიდა. მოითხოვეთ ახალი ბმული.');
  res.json({ success: true, message: 'პაროლი წარმატებით შეიცვალა.' });
}));

router.post('/logout', (_req, res) => {
  res.clearCookie(cookieName, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', path: '/' });
  res.json({ success: true, message: 'ანგარიშიდან გამოხვედით.' });
});
router.get('/me', requireAuth, (req, res) => res.json({ success: true, user: safeUser(req.user) }));
export default router;

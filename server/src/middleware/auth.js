import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { HttpError } from '../utils/httpError.js';

const cookieName = process.env.COOKIE_NAME || 'pc_shop_token';

async function findSessionUser(token) {
  let decoded;
  try { decoded = jwt.verify(token, process.env.JWT_SECRET); }
  catch { throw new HttpError(401, 'სესია ვადაგასულია. ხელახლა შედით.'); }
  const user = await User.findById(decoded.sub).select('_id name email phone location role isActive +tokenVersion');
  if (!user || user.isActive === false) throw new HttpError(401, 'მომხმარებელი ვერ მოიძებნა ან ანგარიში გამორთულია.');
  if ((decoded.tokenVersion ?? 0) !== user.tokenVersion) throw new HttpError(401, 'სესია ვადაგასულია. ხელახლა შედით.');
  return user;
}

function requestToken(req) {
  return req.cookies?.[cookieName]
    || (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null);
}

export const requireAuth = asyncHandler(async (req, _res, next) => {
  const token = requestToken(req);
  if (!token) throw new HttpError(401, 'ავტორიზაცია საჭიროა.');
  req.user = await findSessionUser(token);
  next();
});

export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = requestToken(req);
  if (token) req.user = await findSessionUser(token);
  next();
});

export const requireAdmin = (req, _res, next) => {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'ამ მოქმედებისთვის ადმინისტრატორის უფლებაა საჭირო.'));
  next();
};

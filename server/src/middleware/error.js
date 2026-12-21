export function notFound(req, _res, next) {
  const error = new Error(`მისამართი ვერ მოიძებნა: ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error);
}

export function errorHandler(err, _req, res, _next) {
  const status = err.status || (err.name === 'ValidationError' ? 400 : err.code === 11000 ? 409 : 500);
  let message = err.message || 'სერვერზე მოულოდნელი შეცდომა მოხდა.';
  if (err.code === 11000) message = 'ეს მნიშვნელობა უკვე გამოყენებულია.';
  if (err.name === 'ValidationError') message = Object.values(err.errors).map(e => e.message).join(' ');
  if (process.env.NODE_ENV === 'production' && status === 500) message = 'სერვერზე შეცდომა მოხდა. სცადეთ მოგვიანებით.';
  res.status(status).json({ success: false, message, ...(err.details ? { details: err.details } : {}) });
}

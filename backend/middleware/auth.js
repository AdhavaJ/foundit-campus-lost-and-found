import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (!token) return res.status(401).json({ success: false, message: 'Please sign in to continue.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: payload.id };
    next();
  } catch {
    return res.status(401).json({ success: false, message: 'Your session is invalid or expired. Please sign in again.' });
  }
}

export function optionalAuth(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.slice(7) : null;
  if (token) {
    try { req.user = { id: jwt.verify(token, process.env.JWT_SECRET).id }; } catch { /* Public details remain available with expired sessions. */ }
  }
  next();
}

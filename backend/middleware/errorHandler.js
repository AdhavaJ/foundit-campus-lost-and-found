export function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.path}` });
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);
  if (err.name === 'ValidationError' || err.name === 'CastError' || err.code === 11000 || err.name === 'MulterError') {
    const message = err.code === 11000 ? 'An account with this email already exists.' : err.message;
    return res.status(400).json({ success: false, message });
  }
  if (err.message === 'Please upload an image file.') return res.status(400).json({ success: false, message: err.message });
  console.error(err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Something went wrong.' });
}

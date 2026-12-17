import mongoose from 'mongoose';
import { pipeline } from 'node:stream/promises';

const bucketName = 'founditImages';

function getBucket() {
  if (!mongoose.connection.db) throw new Error('Image storage is not connected to MongoDB.');
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, { bucketName });
}

export async function storeImage(file) {
  if (process.env.VERCEL !== '1') return `/uploads/${file.filename}`;
  if (!file.buffer) throw new Error('The uploaded image is not available in memory.');

  const bucket = getBucket();
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(file.originalname, {
      metadata: { contentType: file.mimetype }
    });
    stream.once('error', reject);
    stream.once('finish', () => resolve(`/api/images/${stream.id.toString()}`));
    stream.end(file.buffer);
  });
}

export async function serveImage(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Image not found.' });
    }
    const bucket = getBucket();
    const fileId = new mongoose.Types.ObjectId(req.params.id);
    const [file] = await bucket.find({ _id: fileId }).limit(1).toArray();
    if (!file) return res.status(404).json({ success: false, message: 'Image not found.' });

    res.setHeader('Content-Type', file.metadata?.contentType || 'application/octet-stream');
    res.setHeader('Content-Length', file.length);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=3600');
    await pipeline(bucket.openDownloadStream(fileId), res);
  } catch (err) {
    if (!res.headersSent) next(err);
    else res.destroy(err);
  }
}

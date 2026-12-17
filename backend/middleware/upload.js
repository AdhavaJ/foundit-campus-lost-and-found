import multer from 'multer';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';

const uploadDir = path.resolve('uploads');
const useGridFs = process.env.VERCEL === '1';
if (!useGridFs) fs.mkdirSync(uploadDir, { recursive: true });
const storage = useGridFs
  ? multer.memoryStorage()
  : multer.diskStorage({ destination: uploadDir, filename: (req, file, cb) => cb(null, `${randomUUID()}${path.extname(file.originalname).toLowerCase()}`) });
export const upload = multer({ storage, limits: { fileSize: 5 * 1024 * 1024 }, fileFilter: (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) cb(null, true);
  else cb(new Error('Please upload an image file.'));
} });

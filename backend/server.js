import 'dotenv/config';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

const port = process.env.PORT || 5000;
connectDB(process.env.MONGODB_URI)
  .then(() => createApp().listen(port, () => console.log(`FoundIt API listening on ${port}`)))
  .catch((err) => { console.error(err.message); process.exit(1); });

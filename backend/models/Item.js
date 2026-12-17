import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, minlength: 3, maxlength: 100 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 1000 },
  category: { type: String, required: true, enum: ['Electronics', 'ID/Cards', 'Clothing', 'Accessories', 'Books', 'Other'] },
  status: { type: String, required: true, enum: ['lost', 'found', 'resolved'], default: 'lost' },
  location: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
  date: { type: Date, required: true },
  imageUrl: { type: String, default: '' },
  postedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });
export default mongoose.model('Item', itemSchema);

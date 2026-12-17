import Item from '../models/Item.js';
import { storeImage } from '../services/imageStorage.js';

const populated = (query, includeEmail = false) => query.populate('postedBy', includeEmail ? 'name email' : 'name');
export async function listItems(req, res, next) {
  try {
    const { search, category, status } = req.query;
    const categories = ['Electronics', 'ID/Cards', 'Clothing', 'Accessories', 'Books', 'Other'];
    if (category && !categories.includes(category)) return res.status(400).json({ success: false, message: 'Choose a valid category filter.' });
    if (status && !['lost', 'found', 'resolved'].includes(status)) return res.status(400).json({ success: false, message: 'Choose a valid status filter.' });
    const filter = {};
    if (category) filter.category = category;
    if (status) filter.status = status;
    if (search?.trim()) filter.$or = ['title', 'description', 'location'].map((key) => ({ [key]: { $regex: search.trim(), $options: 'i' } }));
    const items = await populated(Item.find(filter).sort({ createdAt: -1 }));
    res.json({ success: true, items });
  } catch (err) { next(err); }
}
export async function getItem(req, res, next) {
  try {
    const item = await populated(Item.findById(req.params.id), Boolean(req.user));
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    res.json({ success: true, item });
  } catch (err) { next(err); }
}
export async function createItem(req, res, next) {
  try {
    const imageUrl = req.file ? await storeImage(req.file) : '';
    const values = { ...req.body, postedBy: req.user.id, imageUrl };
    if (!['lost', 'found'].includes(values.status)) return res.status(400).json({ success: false, message: 'New posts must be marked lost or found.' });
    if (typeof values.date === 'string') values.date = new Date(values.date);
    const item = await Item.create(values);
    await item.populate('postedBy', 'name email');
    res.status(201).json({ success: true, item });
  } catch (err) { next(err); }
}
export async function updateItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (!item.postedBy.equals(req.user.id)) return res.status(403).json({ success: false, message: 'You can only update your own posts.' });
    const allowed = ['title', 'description', 'category', 'status', 'location', 'date'];
    allowed.forEach((key) => { if (req.body[key] !== undefined) item[key] = req.body[key]; });
    if (req.file) item.imageUrl = await storeImage(req.file);
    await item.save();
    await item.populate('postedBy', 'name email');
    res.json({ success: true, item });
  } catch (err) { next(err); }
}
export async function resolveItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (!item.postedBy.equals(req.user.id)) return res.status(403).json({ success: false, message: 'You can only resolve your own posts.' });
    item.status = 'resolved'; await item.save(); await item.populate('postedBy', 'name email');
    res.json({ success: true, item });
  } catch (err) { next(err); }
}
export async function deleteItem(req, res, next) {
  try {
    const item = await Item.findById(req.params.id);
    if (!item) return res.status(404).json({ success: false, message: 'Item not found.' });
    if (!item.postedBy.equals(req.user.id)) return res.status(403).json({ success: false, message: 'You can only delete your own posts.' });
    await item.deleteOne(); res.json({ success: true, message: 'Post deleted.' });
  } catch (err) { next(err); }
}
export async function myItems(req, res, next) {
  try { const items = await populated(Item.find({ postedBy: req.user.id }).sort({ createdAt: -1 })); res.json({ success: true, items }); }
  catch (err) { next(err); }
}

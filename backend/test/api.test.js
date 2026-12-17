import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { rm } from 'node:fs/promises';
import path from 'node:path';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = 'foundit-test-secret-with-enough-entropy';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

let mongo;
let mongoose;
let User;
let Item;
let app;
let appFactory;
const uploadedFiles = [];

before(async () => {
  mongo = await MongoMemoryServer.create();
  const database = await import('mongoose');
  mongoose = database.default;
  await mongoose.connect(mongo.getUri());
  ({ default: User } = await import('../models/User.js'));
  ({ default: Item } = await import('../models/Item.js'));
  ({ createApp: appFactory } = await import('../app.js'));
  app = appFactory();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany({}), Item.deleteMany({})]);
});

after(async () => {
  await Promise.all(uploadedFiles.map((file) => rm(file, { force: true })));
  if (mongoose) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

async function register(name, email) {
  const response = await request(app).post('/api/auth/register').send({ name, email, password: 'foundit-pass-123' });
  assert.equal(response.status, 201);
  return response.body;
}

async function createItem(token, overrides = {}) {
  return request(app).post('/api/items').set('Authorization', `Bearer ${token}`).send({
    title: 'Blue water bottle', description: 'A blue bottle with a silver sticker.', category: 'Accessories',
    status: 'found', location: 'Main library, second floor', date: '2026-12-16', ...overrides
  });
}

test('auth validates, hashes passwords, returns a token and serves the current profile', async () => {
  const created = await register('Avery Student', 'avery@example.edu');
  assert.ok(created.token);
  assert.deepEqual(created.user, { id: created.user.id, name: 'Avery Student', email: 'avery@example.edu' });
  const stored = await User.findOne({ email: 'avery@example.edu' }).select('+password');
  assert.notEqual(stored.password, 'foundit-pass-123');

  const login = await request(app).post('/api/auth/login').send({ email: 'AVERY@example.edu', password: 'foundit-pass-123' });
  assert.equal(login.status, 200);
  const profile = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${login.body.token}`);
  assert.equal(profile.body.user.email, 'avery@example.edu');
  assert.equal((await request(app).post('/api/auth/register').send({ name: 'A', email: 'bad', password: 'short' })).status, 400);
  assert.equal((await request(app).post('/api/auth/login').send({ email: 'avery@example.edu', password: 'wrong-pass' })).status, 401);
});

test('item creation validates and browse filters work; email is private to signed-in detail requests', async () => {
  const owner = await register('Jordan Owner', 'jordan@example.edu');
  assert.equal((await request(app).post('/api/items').send({})).status, 401);
  assert.equal((await createItem('invalid-token')).status, 401);
  assert.equal((await createItem(owner.token, { title: 'x' })).status, 400);
  const created = await createItem(owner.token);
  assert.equal(created.status, 201);
  const id = created.body.item._id;

  const results = await request(app).get('/api/items').query({ search: 'bottle', category: 'Accessories', status: 'found' });
  assert.equal(results.status, 200);
  assert.equal(results.body.items.length, 1);
  assert.equal(results.body.items[0].postedBy.email, undefined);
  assert.equal((await request(app).get(`/api/items/${id}`)).body.item.postedBy.email, undefined);
  assert.equal((await request(app).get(`/api/items/${id}`).set('Authorization', `Bearer ${owner.token}`)).body.item.postedBy.email, 'jordan@example.edu');
  assert.equal((await request(app).get('/api/items').query({ status: 'bogus' })).status, 400);
});

test('image uploads accept images, expose them from the static route, and reject other files', async () => {
  const owner = await register('Morgan Finder', 'morgan@example.edu');
  const image = await request(app).post('/api/items').set('Authorization', `Bearer ${owner.token}`)
    .field('title', 'Green notebook').field('description', 'Small green notebook with a name inside.')
    .field('category', 'Books').field('status', 'found').field('location', 'West lecture hall')
    .field('date', '2026-12-16').attach('image', Buffer.from('foundit-test-image'), { filename: 'notebook.png', contentType: 'image/png' });
  assert.equal(image.status, 201);
  assert.match(image.body.item.imageUrl, /^\/uploads\//);
  const filename = path.basename(image.body.item.imageUrl);
  uploadedFiles.push(path.resolve('uploads', filename));
  assert.equal((await request(app).get(image.body.item.imageUrl)).status, 200);

  const rejected = await request(app).post('/api/items').set('Authorization', `Bearer ${owner.token}`)
    .field('title', 'Paper note').field('description', 'A handwritten note in a blue envelope.')
    .field('category', 'Other').field('status', 'found').field('location', 'Cafeteria')
    .field('date', '2026-12-16').attach('image', Buffer.from('not an image'), { filename: 'note.txt', contentType: 'text/plain' });
  assert.equal(rejected.status, 400);
});

test('item ownership protects resolve, update and delete; owners can complete the workflow', async () => {
  const owner = await register('Casey Owner', 'casey@example.edu');
  const other = await register('Taylor Other', 'taylor@example.edu');
  const created = await createItem(owner.token);
  const id = created.body.item._id;

  assert.equal((await request(app).patch(`/api/items/${id}/resolve`).set('Authorization', `Bearer ${other.token}`)).status, 403);
  assert.equal((await request(app).put(`/api/items/${id}`).set('Authorization', `Bearer ${other.token}`).send({ title: 'Hijacked title' })).status, 403);
  assert.equal((await request(app).delete(`/api/items/${id}`).set('Authorization', `Bearer ${other.token}`)).status, 403);

  const update = await request(app).put(`/api/items/${id}`).set('Authorization', `Bearer ${owner.token}`).send({ location: 'Arts building lobby' });
  assert.equal(update.status, 200);
  assert.equal(update.body.item.location, 'Arts building lobby');
  const resolved = await request(app).patch(`/api/items/${id}/resolve`).set('Authorization', `Bearer ${owner.token}`);
  assert.equal(resolved.body.item.status, 'resolved');
  assert.equal((await request(app).get('/api/items/mine').set('Authorization', `Bearer ${owner.token}`)).body.items.length, 1);
  assert.equal((await request(app).delete(`/api/items/${id}`).set('Authorization', `Bearer ${owner.token}`)).status, 200);
  assert.equal((await request(app).get(`/api/items/${id}`)).status, 404);
});

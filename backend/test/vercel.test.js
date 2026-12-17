import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.VERCEL = '1';
process.env.CLIENT_ORIGIN = 'https://foundit.example.vercel.app';
process.env.JWT_SECRET = 'foundit-vercel-test-secret-with-enough-entropy';

let mongo;
let mongoose;
let app;

before(async () => {
  mongo = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongo.getUri();
  mongoose = (await import('mongoose')).default;
  app = (await import('../app.js')).default;
});

after(async () => {
  if (mongoose) await mongoose.disconnect();
  if (mongo) await mongo.stop();
});

test('Vercel mode persists image uploads in MongoDB GridFS and serves them by API URL', async () => {
  const registration = await request(app).post('/api/auth/register').send({
    name: 'Vercel Demo', email: 'vercel@example.edu', password: 'foundit-pass-123'
  });
  assert.equal(registration.status, 201);

  const upload = await request(app).post('/api/items')
    .set('Authorization', `Bearer ${registration.body.token}`)
    .field('title', 'Blue notebook')
    .field('description', 'A small blue notebook with a name inside.')
    .field('category', 'Books')
    .field('status', 'found')
    .field('location', 'Main library')
    .field('date', '2026-12-16')
    .attach('image', Buffer.from('foundit-gridfs-image'), { filename: 'notebook.png', contentType: 'image/png' });

  assert.equal(upload.status, 201);
  const imageUrl = upload.body.item.imageUrl;
  assert.match(imageUrl, /^\/api\/images\/[\da-f]{24}$/);

  const image = await request(app).get(imageUrl);
  assert.equal(image.status, 200);
  assert.equal(image.headers['content-type'], 'image/png');
  assert.deepEqual(image.body, Buffer.from('foundit-gridfs-image'));
});

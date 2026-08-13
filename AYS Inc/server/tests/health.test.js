import test from 'node:test';
import assert from 'node:assert';
import request from 'supertest';
import app from '../index.js';

test('Backend Health Check API', async (t) => {
  await t.test('GET /api/receptionist/health returns 200 and online status', async () => {
    const response = await request(app)
      .get('/api/receptionist/health')
      .expect(200);

    assert.strictEqual(response.body.status, 'online');
    assert.strictEqual(response.body.service, 'AYS Inc. Virtual Receptionist Backend Core');
    assert.ok(response.body.timestamp);
  });
});

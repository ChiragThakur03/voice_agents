/**
 * Validation Tests — Task 1.2
 *
 * Covers:
 *  - Unit tests for every validation schema function
 *  - HTTP integration tests via supertest confirming that invalid payloads
 *    receive structured 400 error envelopes from the Express routes
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import app from '../index.js';

import {
  validateCreateSession,
  validateProcessTurn,
  validateEndCall,
  validateBookAppointment,
  validateRescheduleAppointment,
  validateCancelAppointment,
  validateCreateMessage,
  validateTransferCall,
  buildValidationErrorResponse
} from '../src/validation.js';

// ============================================================
// Unit tests: validation schema functions
// ============================================================

test('validateCreateSession', async (t) => {
  await t.test('passes when body is empty (customSessionId is optional)', () => {
    const r = validateCreateSession({});
    assert.equal(r.valid, true);
    assert.deepEqual(r.errors, []);
  });

  await t.test('passes when customSessionId is absent (undefined body)', () => {
    const r = validateCreateSession(undefined);
    assert.equal(r.valid, true);
  });

  await t.test('passes with a valid customSessionId', () => {
    const r = validateCreateSession({ customSessionId: 'sess_abc123' });
    assert.equal(r.valid, true);
  });

  await t.test('fails when customSessionId is not a string', () => {
    const r = validateCreateSession({ customSessionId: 42 });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'customSessionId'));
  });

  await t.test('fails when customSessionId contains illegal characters', () => {
    const r = validateCreateSession({ customSessionId: 'bad session!@#' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'customSessionId'));
  });

  await t.test('fails when customSessionId exceeds 128 characters', () => {
    const r = validateCreateSession({ customSessionId: 'a'.repeat(129) });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'customSessionId'));
  });
});

// ------------------------------------------------------------

test('validateProcessTurn', async (t) => {
  const validBase = { sessionId: 'sess_abc', text: 'Hello there' };

  await t.test('passes with valid sessionId and text', () => {
    const r = validateProcessTurn(validBase);
    assert.equal(r.valid, true);
  });

  await t.test('fails when sessionId is missing', () => {
    const r = validateProcessTurn({ text: 'Hi' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'sessionId'));
  });

  await t.test('fails when sessionId is empty string', () => {
    const r = validateProcessTurn({ sessionId: '', text: 'Hi' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'sessionId'));
  });

  await t.test('fails when sessionId contains invalid characters', () => {
    const r = validateProcessTurn({ sessionId: 'abc def', text: 'Hi' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'sessionId'));
  });

  await t.test('fails when text is missing', () => {
    const r = validateProcessTurn({ sessionId: 'sess_abc' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'text'));
  });

  await t.test('fails when text is empty string', () => {
    const r = validateProcessTurn({ sessionId: 'sess_abc', text: '' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'text'));
  });

  await t.test('fails when text is not a string', () => {
    const r = validateProcessTurn({ sessionId: 'sess_abc', text: 123 });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'text'));
  });

  await t.test('fails when text exceeds 4096 characters', () => {
    const r = validateProcessTurn({ sessionId: 'sess_abc', text: 'x'.repeat(4097) });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'text'));
  });

  await t.test('fails when body is null/undefined', () => {
    const r = validateProcessTurn(null);
    assert.equal(r.valid, false);
  });
});

// ------------------------------------------------------------

test('validateEndCall', async (t) => {
  await t.test('passes with valid sessionId and no reason', () => {
    const r = validateEndCall({ sessionId: 'sess_abc' });
    assert.equal(r.valid, true);
  });

  await t.test('passes with valid sessionId and reason', () => {
    const r = validateEndCall({ sessionId: 'sess_abc', reason: 'user_hung_up' });
    assert.equal(r.valid, true);
  });

  await t.test('fails when sessionId is missing', () => {
    const r = validateEndCall({});
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'sessionId'));
  });

  await t.test('fails when reason is not a string', () => {
    const r = validateEndCall({ sessionId: 'sess_abc', reason: 99 });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'reason'));
  });

  await t.test('fails when reason exceeds 256 characters', () => {
    const r = validateEndCall({ sessionId: 'sess_abc', reason: 'x'.repeat(257) });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'reason'));
  });
});

// ------------------------------------------------------------

test('validateBookAppointment', async (t) => {
  const validInput = { clientName: 'Jane Doe', date: '2026-09-01', time: '10:00 AM' };

  await t.test('passes with required fields', () => {
    const r = validateBookAppointment(validInput);
    assert.equal(r.valid, true);
  });

  await t.test('fails when clientName is missing', () => {
    const r = validateBookAppointment({ date: '2026-09-01', time: '10:00 AM' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'clientName'));
  });

  await t.test('fails when date is missing', () => {
    const r = validateBookAppointment({ clientName: 'Jane', time: '10:00 AM' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'date'));
  });

  await t.test('fails when date format is wrong', () => {
    const r = validateBookAppointment({ clientName: 'Jane', date: '01/09/2026', time: '10:00 AM' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'date'));
  });

  await t.test('fails when time is missing', () => {
    const r = validateBookAppointment({ clientName: 'Jane', date: '2026-09-01' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'time'));
  });

  await t.test('passes with optional fields included', () => {
    const r = validateBookAppointment({
      ...validInput,
      service: 'Consultation',
      phone: '555-000-1111',
      staffName: 'Dr. Smith'
    });
    assert.equal(r.valid, true);
  });
});

// ------------------------------------------------------------

test('validateRescheduleAppointment', async (t) => {
  const validInput = { appointmentId: 'app_1', newDate: '2026-09-05', newTime: '02:00 PM' };

  await t.test('passes with required fields', () => {
    const r = validateRescheduleAppointment(validInput);
    assert.equal(r.valid, true);
  });

  await t.test('fails when appointmentId is missing', () => {
    const r = validateRescheduleAppointment({ newDate: '2026-09-05', newTime: '02:00 PM' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'appointmentId'));
  });

  await t.test('fails when newDate has invalid format', () => {
    const r = validateRescheduleAppointment({ appointmentId: 'app_1', newDate: '5th Sept', newTime: '02:00 PM' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'newDate'));
  });

  await t.test('fails when newTime is missing', () => {
    const r = validateRescheduleAppointment({ appointmentId: 'app_1', newDate: '2026-09-05' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'newTime'));
  });
});

// ------------------------------------------------------------

test('validateCancelAppointment', async (t) => {
  await t.test('passes with valid id', () => {
    const r = validateCancelAppointment({ id: 'app_1' });
    assert.equal(r.valid, true);
  });

  await t.test('fails when id is missing', () => {
    const r = validateCancelAppointment({});
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'id'));
  });

  await t.test('fails when id is not a string', () => {
    const r = validateCancelAppointment({ id: 123 });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'id'));
  });
});

// ------------------------------------------------------------

test('validateCreateMessage', async (t) => {
  const validInput = { callerName: 'Alice', phone: '555-111-2222', reason: 'Billing question' };

  await t.test('passes with required fields', () => {
    const r = validateCreateMessage(validInput);
    assert.equal(r.valid, true);
  });

  await t.test('fails when callerName is missing', () => {
    const r = validateCreateMessage({ phone: '555-111-2222', reason: 'Q' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'callerName'));
  });

  await t.test('fails when phone is missing', () => {
    const r = validateCreateMessage({ callerName: 'Alice', reason: 'Q' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'phone'));
  });

  await t.test('fails when reason is missing', () => {
    const r = validateCreateMessage({ callerName: 'Alice', phone: '555-111-2222' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'reason'));
  });

  await t.test('fails when urgency is not a recognised value', () => {
    const r = validateCreateMessage({ ...validInput, urgency: 'DEFCON1' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'urgency'));
  });

  await t.test('passes with valid urgency value', () => {
    const r = validateCreateMessage({ ...validInput, urgency: 'Urgent' });
    assert.equal(r.valid, true);
  });
});

// ------------------------------------------------------------

test('validateTransferCall', async (t) => {
  await t.test('passes with valid staffMember object', () => {
    const r = validateTransferCall({ staffMember: { name: 'Sarah Jenkins', status: 'Available' } });
    assert.equal(r.valid, true);
  });

  await t.test('fails when staffMember is missing', () => {
    const r = validateTransferCall({});
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'staffMember'));
  });

  await t.test('fails when staffMember is not an object', () => {
    const r = validateTransferCall({ staffMember: 'Sarah' });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'staffMember'));
  });

  await t.test('fails when staffMember.name is missing', () => {
    const r = validateTransferCall({ staffMember: { status: 'Available' } });
    assert.equal(r.valid, false);
    assert.ok(r.errors.some((e) => e.field === 'staffMember.name'));
  });
});

// ------------------------------------------------------------

test('buildValidationErrorResponse', async (t) => {
  await t.test('returns a structured error envelope', () => {
    const errors = [{ field: 'sessionId', message: 'sessionId is required.' }];
    const envelope = buildValidationErrorResponse(errors);
    assert.equal(envelope.success, false);
    assert.equal(envelope.errorCategory, 'INVALID_REQUEST');
    assert.ok(typeof envelope.message === 'string');
    assert.deepEqual(envelope.errors, errors);
  });
});

// ============================================================
// HTTP integration tests via supertest
// ============================================================

test('POST /api/receptionist/start-session — validation', async (t) => {
  await t.test('rejects non-string customSessionId with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/start-session')
      .send({ customSessionId: 12345 })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.ok(Array.isArray(res.body.errors));
    assert.ok(res.body.errors.some((e) => e.field === 'customSessionId'));
  });

  await t.test('rejects customSessionId with illegal characters with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/start-session')
      .send({ customSessionId: 'bad id with spaces!' })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
  });

  await t.test('accepts empty body (no customSessionId)', async () => {
    const res = await request(app)
      .post('/api/receptionist/start-session')
      .send({})
      .expect(200);

    assert.equal(res.body.success, true);
    assert.ok(res.body.sessionId);
  });
});

// ------------------------------------------------------------

test('POST /api/receptionist/process-turn — validation', async (t) => {
  await t.test('rejects missing sessionId with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ text: 'Hello' })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.ok(res.body.errors.some((e) => e.field === 'sessionId'));
  });

  await t.test('rejects missing text with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ sessionId: 'sess_abc' })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.ok(res.body.errors.some((e) => e.field === 'text'));
  });

  await t.test('rejects empty text with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ sessionId: 'sess_abc', text: '' })
      .expect(400);

    assert.equal(res.body.success, false);
  });

  await t.test('rejects invalid sessionId format (contains spaces) with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ sessionId: 'bad session id', text: 'Hi' })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
  });

  await t.test('rejects text exceeding 4096 characters with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ sessionId: 'sess_abc', text: 'x'.repeat(4097) })
      .expect(400);

    assert.equal(res.body.success, false);
  });

  await t.test('returns 404 for valid payload but unknown session', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ sessionId: 'nonexistent-session', text: 'Hello' })
      .expect(404);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_SESSION');
  });
});

// ------------------------------------------------------------

test('POST /api/receptionist/end-session — validation', async (t) => {
  await t.test('rejects missing sessionId with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/end-session')
      .send({})
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.ok(res.body.errors.some((e) => e.field === 'sessionId'));
  });

  await t.test('rejects non-string reason with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/end-session')
      .send({ sessionId: 'sess_abc', reason: 999 })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.ok(res.body.errors.some((e) => e.field === 'reason'));
  });
});

// ------------------------------------------------------------

test('POST /api/receptionist/appointments/cancel — validation', async (t) => {
  await t.test('rejects missing id with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/appointments/cancel')
      .send({})
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.ok(res.body.errors.some((e) => e.field === 'id'));
  });

  await t.test('rejects non-string id with 400', async () => {
    const res = await request(app)
      .post('/api/receptionist/appointments/cancel')
      .send({ id: true })
      .expect(400);

    assert.equal(res.body.success, false);
    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
  });
});

// ------------------------------------------------------------
// Distinguish validation errors from internal server errors
// ------------------------------------------------------------

test('Error category distinction', async (t) => {
  await t.test('validation errors carry INVALID_REQUEST category, not INTERNAL_ERROR', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ text: 'Hello' }) // missing sessionId
      .expect(400);

    assert.equal(res.body.errorCategory, 'INVALID_REQUEST');
    assert.notEqual(res.body.errorCategory, 'INTERNAL_ERROR');
  });

  await t.test('unknown session errors carry INVALID_SESSION category', async () => {
    const res = await request(app)
      .post('/api/receptionist/process-turn')
      .send({ sessionId: 'ghost-session-xyz', text: 'Hello' })
      .expect(404);

    assert.equal(res.body.errorCategory, 'INVALID_SESSION');
  });
});

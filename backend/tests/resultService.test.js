import test from 'node:test';
import assert from 'node:assert/strict';
import { computeGrade } from '../app/services/resultService.js';
import {
  hashPassword,
  verifyPassword,
  signAccessToken,
  verifyAccessToken,
} from '../app/core/security.js';

test('computeGrade maps mark boundaries accurately', () => {
  assert.deepEqual(computeGrade(95), { grade: 'O', gradePoint: 10, passed: true });
  assert.deepEqual(computeGrade(82), { grade: 'A+', gradePoint: 9, passed: true });
  assert.deepEqual(computeGrade(74), { grade: 'A', gradePoint: 8, passed: true });
  assert.deepEqual(computeGrade(63), { grade: 'B+', gradePoint: 7, passed: true });
  assert.deepEqual(computeGrade(52), { grade: 'B', gradePoint: 6, passed: true });
  assert.deepEqual(computeGrade(40), { grade: 'P', gradePoint: 5, passed: true });
  assert.deepEqual(computeGrade(39), { grade: 'F', gradePoint: 0, passed: false });
});

test('password hashing and verification round-trip', async () => {
  const hash = await hashPassword('admin1234');
  assert.equal(await verifyPassword('admin1234', hash), true);
  assert.equal(await verifyPassword('wrongpass', hash), false);
});

test('JWT signing and verification round-trip', () => {
  const token = signAccessToken({ sub: 1, email: 'admin@osras.com', role: 'ADMIN' });
  const decoded = verifyAccessToken(token);
  assert.equal(decoded.sub, 1);
  assert.equal(decoded.email, 'admin@osras.com');
  assert.equal(decoded.role, 'ADMIN');
});

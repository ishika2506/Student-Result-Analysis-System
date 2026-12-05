import test from 'node:test';
import assert from 'node:assert/strict';

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:8000/api/v1';

test('GET /health returns ok and connected database', async () => {
  const res = await fetch(`${BASE_URL}/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'ok');
  assert.equal(body.database, 'connected');
});

test('GET /meta returns departments and semesters', async () => {
  const res = await fetch(`${BASE_URL}/meta`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.ok(Array.isArray(body.departments) && body.departments.length > 0);
  assert.ok(Array.isArray(body.semesters) && body.semesters.length > 0);
});

test('GET /students rejects unauthenticated requests with 401', async () => {
  const res = await fetch(`${BASE_URL}/students`);
  assert.equal(res.status, 401);
});

test('RBAC: Admin can view all students; Student can only view self and gets 403 on others', async () => {
  const adminRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@osras.com', password: 'admin1234' }),
  });
  assert.equal(adminRes.status, 200);
  const adminData = await adminRes.json();

  const allRes = await fetch(`${BASE_URL}/students?semesterId=1&deptId=1`, {
    headers: { Authorization: `Bearer ${adminData.access_token}` },
  });
  assert.equal(allRes.status, 200);
  const allData = await allRes.json();
  assert.ok(allData.count >= 10);

  const studentRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'student@osras.com', password: 'student1234' }),
  });
  assert.equal(studentRes.status, 200);
  const studentData = await studentRes.json();

  const selfRes = await fetch(`${BASE_URL}/students/101`, {
    headers: { Authorization: `Bearer ${studentData.access_token}` },
  });
  assert.equal(selfRes.status, 200);

  const otherRes = await fetch(`${BASE_URL}/students/102`, {
    headers: { Authorization: `Bearer ${studentData.access_token}` },
  });
  assert.equal(otherRes.status, 403);

  const analyticsRes = await fetch(`${BASE_URL}/analytics/overview`, {
    headers: { Authorization: `Bearer ${studentData.access_token}` },
  });
  assert.equal(analyticsRes.status, 403);
});

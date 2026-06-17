// backend/tests/auth.test.js
const request = require('supertest');
const app     = require('../app');

describe('Auth routes', () => {
  const user = {
    name: 'Teste User',
    email: `teste_${Date.now()}@mail.com`,
    password: 'senha123',
  };
  let token;

  it('POST /api/auth/register → 201', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user.email).toBe(user.email);
  });

  it('POST /api/auth/register duplicado → 409', async () => {
    const res = await request(app).post('/api/auth/register').send(user);
    expect(res.status).toBe(409);
  });

  it('POST /api/auth/login → 200', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: user.password });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('token');
    token = res.body.token;
  });

  it('POST /api/auth/login senha errada → 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'errada' });
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me com token → 200', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(user.email);
  });

  it('GET /api/auth/me sem token → 401', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });
});
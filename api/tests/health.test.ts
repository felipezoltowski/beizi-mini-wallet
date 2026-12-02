import request from 'supertest';
import { createApp } from '../src/app';
import { openDb } from '../src/db/connection';

describe('GET /health', () => {
  it('responde 200 com status ok', async () => {
    const app = createApp(openDb(':memory:'));

    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });
});

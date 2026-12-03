import { describe, expect, it, vi } from 'vitest';
import { AppError } from './errors';
import { route } from './http';

const call = (error: unknown) => route(async () => { throw error; })(new Request('http://t/'), { params: {} });

describe('route', () => {
  it("lets Next's dynamic-rendering signal through", async () => {
    const signal = Object.assign(new Error('Dynamic server usage'), { digest: 'DYNAMIC_SERVER_USAGE' });
    await expect(call(signal)).rejects.toBe(signal);
  });

  it('still turns other errors into a response', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect((await call(new Error('boom'))).status).toBe(500);
    expect((await call(new AppError('NOT_FOUND', 404, 'Nope.'))).status).toBe(404);
    log.mockRestore();
  });
});

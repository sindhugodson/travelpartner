import { afterEach, describe, expect, it, vi } from 'vitest';
import { register } from './serviceWorkerRegistration';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('service worker registration', () => {
  it('unregisters existing workers instead of caching development assets', async () => {
    const unregister = vi.fn().mockResolvedValue(true);
    const serviceWorker = {
      getRegistrations: vi.fn().mockResolvedValue([{ unregister }]),
      register: vi.fn(),
    };
    vi.stubGlobal('navigator', { serviceWorker });

    register();
    await Promise.resolve();

    expect(serviceWorker.register).not.toHaveBeenCalled();
    expect(serviceWorker.getRegistrations).toHaveBeenCalledOnce();
    expect(unregister).toHaveBeenCalledOnce();
  });
});

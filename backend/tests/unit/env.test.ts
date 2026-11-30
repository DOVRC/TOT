import { afterEach, describe, expect, it } from 'vitest';
import { getEnv, getFrontendOrigins, resetEnvCache } from '../../src/config/env.js';

describe('env configuration', () => {
  afterEach(() => {
    resetEnvCache();
  });

  it('loads defaults safely', () => {
    resetEnvCache();
    const env = getEnv();
    expect(env.HOST).toBe('127.0.0.1');
    expect(env.PORT).toBe(8000);
    expect(getFrontendOrigins(env)).toContain('http://localhost:5173');
  });
});

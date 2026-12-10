import { describe, it, expect } from 'vitest';
import { assetUrl } from '../src/assets.js';
describe('assetUrl', () => {
  it('returns full and small urls', () => {
    expect(assetUrl('t-front')).toMatch(/t-front\.webp$/);
    expect(assetUrl('t-front', true)).toMatch(/t-front-sm\.webp$/);
  });
  it('returns null for unknown keys', () => { expect(assetUrl('nope')).toBeNull(); });
});

import { describe, it, expect } from 'vitest';
import { stopFrac, tFromFrac } from '../src/scenes/util.js';
describe('stop mapping', () => {
  it('keeps first and last room clear of the veil', () => {
    expect(stopFrac(0, 9)).toBeGreaterThanOrEqual(0.12);
    expect(stopFrac(8, 9)).toBeLessThanOrEqual(0.88);
    expect(stopFrac(0, 1)).toBeCloseTo(0.12);
  });
  it('round-trips', () => { for (let i = 0; i < 9; i++) expect(tFromFrac(stopFrac(i, 9)) * 8).toBeCloseTo(i); });
});

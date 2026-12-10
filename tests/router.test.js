import { describe, it, expect } from 'vitest';
import { parseHash, buildHash } from '../src/ui/router.js';
describe('router', () => {
  it('parses zone and room', () => expect(parseHash('#zone=sky&room=living')).toEqual({ zone: 'sky', room: 'living' }));
  it('rejects unknown zone and garbage', () => {
    expect(parseHash('#zone=moon')).toEqual({});
    expect(parseHash('#%%%&&')).toEqual({});
    expect(parseHash(undefined)).toEqual({});
  });
  it('drops an unsafe room id', () => expect(parseHash('#zone=sky&room=<script>')).toEqual({ zone: 'sky' }));
  it('round-trips', () => { const s = { zone: 'crown', room: 'terrace' }; expect(parseHash(buildHash(s))).toEqual(s); });
});

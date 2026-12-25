import { calculateDistanceKm } from './geo.util';

describe('calculateDistanceKm', () => {
  it('returns 0 for identical coordinates', () => {
    expect(calculateDistanceKm(12.9716, 77.5946, 12.9716, 77.5946)).toBe(0);
  });

  it('computes realistic distance between two Bengaluru points (~3.5 km)', () => {
    const dist = calculateDistanceKm(12.9716, 77.5946, 12.9352, 77.6245);
    expect(dist).toBeGreaterThan(4.0);
    expect(dist).toBeLessThan(6.5);
  });
});

import { describe, expect, it } from 'vitest';
import { mergeGeometryById, mergeGeometryWithPending } from '../src/lib/farmGeometryIdb';

describe('mergeGeometryById', () => {
  it('prefers local entities when ids collide', () => {
    const remote = [
      { id: 'a', name: 'Remote A' },
      { id: 'b', name: 'Remote B' },
    ];
    const local = [{ id: 'a', name: 'Local A' }];
    const merged = mergeGeometryById(local, remote);
    expect(merged.find((x) => x.id === 'a')?.name).toBe('Local A');
    expect(merged.find((x) => x.id === 'b')?.name).toBe('Remote B');
    expect(merged).toHaveLength(2);
  });
});

describe('mergeGeometryWithPending', () => {
  it('takes the newer cloud pin when this device has nothing queued', () => {
    const local = [{ id: 'bin', lat: 1, updatedAt: '2026-10-29T00:00:00.000Z' }];
    const remote = [{ id: 'bin', lat: 2, updatedAt: '2026-10-31T00:00:00.000Z' }];
    const merged = mergeGeometryWithPending(local, remote, []);
    expect(merged.find((row) => row.id === 'bin')?.lat).toBe(2);
  });

  it('keeps a queued local move ahead of a newer cloud copy', () => {
    const local = [{ id: 'bin', lat: 1, updatedAt: '2026-10-29T00:00:00.000Z' }];
    const remote = [{ id: 'bin', lat: 2, updatedAt: '2026-10-31T00:00:00.000Z' }];
    const merged = mergeGeometryWithPending(local, remote, ['bin']);
    expect(merged.find((row) => row.id === 'bin')?.lat).toBe(1);
  });

  it('keeps local rows when the cloud read failed', () => {
    const local = [{ id: 'bin', lat: 1, updatedAt: '2026-10-29T00:00:00.000Z' }];
    expect(mergeGeometryWithPending(local, null, [])).toEqual(local);
  });
});

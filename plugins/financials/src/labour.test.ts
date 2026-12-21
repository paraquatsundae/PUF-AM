import { describe, expect, it } from 'vitest';
import { labourByBlock, labourCost, type LabourEntry } from './labour';

function entry(patch: Partial<LabourEntry> & Pick<LabourEntry, 'id' | 'blockId'>): LabourEntry {
  return {
    season: '2026',
    operation: 'Spraying',
    operatorId: 'george',
    operatorName: 'George',
    ratePerHour: 35,
    hours: 5,
    createdAt: '2026-12-07T00:00:00.000Z',
    createdBy: 'uid',
    ...patch,
  };
}

describe('labourCost', () => {
  it('prices hours at the rate logged on the line', () => {
    expect(labourCost(5, 35)).toBe(175);
    expect(labourCost(1.5, 35)).toBe(52.5);
  });
});

describe('labourByBlock', () => {
  it('keeps spraying on paddock 3 as its own line', () => {
    const lines = labourByBlock([
      entry({ id: 'a', blockId: 'paddock-3', operation: 'Spraying', hours: 5, ratePerHour: 35 }),
    ]);
    expect(lines.get('paddock-3')).toEqual([
      {
        id: 'a',
        operation: 'Spraying',
        operatorName: 'George',
        hours: 5,
        ratePerHour: 35,
        cost: 175,
      },
    ]);
  });

  it('sums two operations on the same block without mixing blocks', () => {
    const lines = labourByBlock([
      entry({ id: 'a', blockId: 'paddock-3', operation: 'Spraying', hours: 5 }),
      entry({ id: 'b', blockId: 'paddock-3', operation: 'Harvest', hours: 2, ratePerHour: 40, operatorName: 'Sam' }),
      entry({ id: 'c', blockId: 'paddock-1', operation: 'Spraying', hours: 1 }),
    ]);
    expect(lines.get('paddock-3')?.map((line) => line.cost)).toEqual([175, 80]);
    expect(lines.get('paddock-1')).toHaveLength(1);
  });
});

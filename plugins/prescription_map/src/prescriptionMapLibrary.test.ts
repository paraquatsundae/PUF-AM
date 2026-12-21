import { describe, expect, it } from 'vitest';
import { groupRxMapsByPaddock, referenceLibraryMaps } from './prescriptionMapLibrary';
import type { PrescriptionMapDoc } from './prescriptionMapTypes';

function map(
  partial: Pick<PrescriptionMapDoc, 'id' | 'name' | 'kind'> &
    Partial<Pick<PrescriptionMapDoc, 'paddockId' | 'folder' | 'updatedAt'>>
): PrescriptionMapDoc {
  return {
    paddockId: partial.paddockId ?? null,
    folder: partial.folder ?? 'Rx_maps',
    productLabel: '',
    rateUnit: 'L/ha',
    productUnit: 'L',
    zones: [],
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: partial.updatedAt ?? '2026-12-01T00:00:00.000Z',
    ...partial,
  };
}

describe('prescriptionMapLibrary', () => {
  it('groups prescriptions by paddock and leaves references out', () => {
    const groups = groupRxMapsByPaddock(
      [
        map({ id: 'a', name: 'knock', kind: 'prescription', paddockId: 'w', updatedAt: '2026-12-02T00:00:00.000Z' }),
        map({ id: 'b', name: 'older', kind: 'prescription', paddockId: 'w', updatedAt: '2026-12-01T00:00:00.000Z' }),
        map({ id: 'c', name: 'urea', kind: 'prescription', paddockId: 'b18' }),
        map({ id: 'r', name: 'biomass', kind: 'reference', paddockId: 'w' }),
      ],
      (id) => (id === 'w' ? 'Warranty' : 'Block 18')
    );
    expect(groups.map((g) => g.title)).toEqual(['Block 18', 'Warranty']);
    expect(groups[1].maps.map((m) => m.name)).toEqual(['knock', 'older']);
    expect(referenceLibraryMaps([map({ id: 'r', name: 'biomass', kind: 'reference' })])).toHaveLength(1);
  });
});

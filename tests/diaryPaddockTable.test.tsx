// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiaryPaddockTable } from '../src/components/diary/DiaryPaddockTable';
import type { DiarySection } from '../src/lib/farmDiaryView';
import type { OrchardBlock } from '../src/lib/mapStore';

vi.mock('../src/components/diary/DiaryEventPhotos', () => ({
  DiaryEventPhotos: () => null,
}));

const sections: DiarySection[] = [
  {
    id: 'b3',
    title: '3',
    detail: '1 ha · Howard · 1 entry',
    events: [
      {
        id: 'spray-1',
        date: '2026-10-07',
        type: 'spray',
        sprayType: 'chem',
        agentName: 'copper',
        notes: 'wet leaves',
        blockId: 'b3',
      },
    ],
  },
  {
    id: 'b14',
    title: '14',
    detail: '2 ha · Howard · 1 entry',
    events: [
      {
        id: 'water-1',
        date: '2026-10-02',
        type: 'irrigation',
        irrigationAmount: 12,
        blockId: 'b14',
      },
    ],
  },
];

const blocks = [
  { id: 'b3', name: '3', cultivar: 'Howard', areaHa: 1 },
  { id: 'b14', name: '14', cultivar: 'Howard', areaHa: 2 },
] as OrchardBlock[];

const handlers = {
  onAskDelete: vi.fn(),
  onCancelDelete: vi.fn(),
  onConfirmDelete: vi.fn(),
  onAcceptSafety: vi.fn(),
  onMarkDone: vi.fn(),
  onCancelPlan: vi.fn(),
  onUnlinkIssue: vi.fn(),
};

afterEach(() => cleanup());

describe('paddock diary table', () => {
  it('lists one row per paddock and opens that paddock’s entries on click', () => {
    render(
      <DiaryPaddockTable
        farmId="farm_1"
        blocks={blocks}
        sections={sections}
        focusBlockId={null}
        canEdit={false}
        deleteConfirmId={null}
        {...handlers}
      />
    );

    expect(screen.getByRole('button', { name: '3' })).toBeTruthy();
    expect(screen.getByRole('button', { name: '14' })).toBeTruthy();
    expect(screen.getByText('2 paddocks')).toBeTruthy();
    expect(screen.queryByText('Applied copper')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: '3' }));
    expect(screen.getByText('Applied copper')).toBeTruthy();
    expect(screen.queryByText('wet leaves')).toBeNull();
    expect(screen.queryByText('Irrigation')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Applied copper/ }));
    expect(screen.getByText('wet leaves')).toBeTruthy();
  });
});

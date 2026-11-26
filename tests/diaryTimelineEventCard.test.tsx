// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DiaryTimelineEventCard } from '../src/components/diary/DiaryTimelineEventCard';
import type { DiaryEvent } from '../src/lib/farmDiary';

vi.mock('../src/components/diary/DiaryEventPhotos', () => ({
  DiaryEventPhotos: () => null,
}));

const spray: DiaryEvent = {
  id: 'spray-1',
  date: '2026-10-07',
  type: 'spray',
  sprayType: 'chem',
  agentName: 'copper',
  applicationMethod: 'ground',
  notes: 'wet leaves',
};

const handlers = {
  onAskDelete: vi.fn(),
  onCancelDelete: vi.fn(),
  onConfirmDelete: vi.fn(),
  onAcceptSafety: vi.fn(),
  onMarkDone: vi.fn(),
  onCancelPlan: vi.fn(),
  onUnlinkIssue: vi.fn(),
};

afterEach(() => {
  cleanup();
});

describe('diary timeline cards', () => {
  it('keeps the application details closed until the row is clicked', () => {
    render(
      <DiaryTimelineEventCard
        event={spray}
        canEdit={false}
        deleteConfirmId={null}
        {...handlers}
      />
    );

    expect(screen.getByRole('button', { name: /Applied copper/ })).toBeTruthy();
    expect(screen.queryByText('wet leaves')).toBeNull();
    expect(screen.queryByText('Ground Sprayer')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Applied copper/ }));
    expect(screen.getByText('wet leaves')).toBeTruthy();
    expect(screen.getByText('Ground Sprayer')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Applied copper/ }));
    expect(screen.queryByText('wet leaves')).toBeNull();
  });

  it('opens a focused entry so a linked application is ready to act on', () => {
    render(
      <DiaryTimelineEventCard
        event={spray}
        focused
        canEdit={false}
        deleteConfirmId={null}
        {...handlers}
      />
    );

    expect(screen.getByText('wet leaves')).toBeTruthy();
  });
});

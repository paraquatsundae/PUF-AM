import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { downloadFarmExportJson } from '../lib/farmExport';
import { downloadFarmExportDiaryCsv } from '../lib/farmExportSheets';
import type { DiaryEvent } from '../lib/farmDiary';
import { getLastFarm } from '../lib/deviceSession';
import type { OrchardBlock } from '../lib/mapStore';
import {
  type DiaryFilter,
  type DiaryPageMode,
  downloadDiaryCsv,
  type DiaryArrange,
  buildDiarySections,
  filterDiaryEvents,
} from '../lib/farmDiaryView';

export function useFarmDiaryPage(
  events: DiaryEvent[],
  blocks: OrchardBlock[],
  farmId: string | undefined,
  farmName: string | undefined
) {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusBlockId = searchParams.get('block');
  const focusEventId = searchParams.get('event');
  const pageMode: DiaryPageMode = searchParams.get('view') === 'issues' ? 'issues' : 'timeline';
  const arrange: DiaryArrange = searchParams.get('group') === 'date' ? 'date' : 'paddocks';
  const [filter, setFilter] = useState<DiaryFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [safetyForEventId, setSafetyForEventId] = useState<string | null>(null);
  const [exportBusy, setExportBusy] = useState<'json' | 'csv' | null>(null);

  const setPageMode = (mode: DiaryPageMode) => {
    const next = new URLSearchParams(searchParams);
    if (mode === 'issues') next.set('view', 'issues');
    else next.delete('view');
    setSearchParams(next, { replace: true });
  };

  const setArrange = (next: DiaryArrange) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'date') params.set('group', 'date');
    else params.delete('group');
    setSearchParams(params, { replace: true });
  };

  const setFocusBlock = (blockId: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (blockId) next.set('block', blockId);
    else next.delete('block');
    setSearchParams(next, { replace: true });
  };

  const focusBlock = useMemo(
    () => (focusBlockId ? blocks.find((b) => b.id === focusBlockId) : undefined),
    [blocks, focusBlockId]
  );

  const blocksSorted = useMemo(
    () => [...blocks].sort((a, b) => (a.name || '').localeCompare(b.name || '')),
    [blocks]
  );

  const filteredEvents = useMemo(
    () => filterDiaryEvents(events, { filter, searchQuery, focusBlockId }),
    [events, filter, searchQuery, focusBlockId]
  );

  const sections = useMemo(
    () => buildDiarySections(arrange, filteredEvents, blocks, focusBlockId),
    [arrange, filteredEvents, blocks, focusBlockId]
  );

  useEffect(() => {
    if (!focusBlockId || arrange !== 'paddocks') return;
    const t = window.setTimeout(() => {
      document.getElementById(`diary-block-${focusBlockId}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
    return () => window.clearTimeout(t);
  }, [focusBlockId, arrange, sections]);

  useEffect(() => {
    if (!focusEventId) return;
    setFilter('all');
    const t = window.setTimeout(() => {
      document.getElementById(`diary-event-${focusEventId}`)?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 120);
    return () => window.clearTimeout(t);
  }, [focusEventId, filteredEvents]);

  const handleExport = () => downloadDiaryCsv(filteredEvents);

  const exportFarmJson = () => {
    if (!farmId) return;
    void (async () => {
      setExportBusy('json');
      try {
        await downloadFarmExportJson(farmId, {
          farmName: getLastFarm()?.farmName || farmName,
          includeIssues: false,
          includeIssuesArchive: false,
        });
      } finally {
        setExportBusy(null);
      }
    })();
  };

  const exportDiaryCsv = () => {
    if (!farmId) return;
    void (async () => {
      setExportBusy('csv');
      try {
        await downloadFarmExportDiaryCsv(farmId, {
          farmName: getLastFarm()?.farmName || farmName,
        });
      } finally {
        setExportBusy(null);
      }
    })();
  };

  return {
    focusBlockId,
    focusEventId,
    pageMode,
    setPageMode,
    setFocusBlock,
    focusBlock,
    blocksSorted,
    filter,
    setFilter,
    searchQuery,
    setSearchQuery,
    arrange,
    setArrange,
    filteredEvents,
    sections,
    handleExport,
    exportBusy,
    exportFarmJson,
    exportDiaryCsv,
    deleteConfirmId,
    setDeleteConfirmId,
    safetyForEventId,
    setSafetyForEventId,
  };
}

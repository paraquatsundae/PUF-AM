import { FolderOpen, Trash2 } from 'lucide-react';
import { groupRxMapsByPaddock, referenceLibraryMaps } from './prescriptionMapLibrary';
import { RX_MAPS_FOLDER } from './prescriptionMapNaming';
import type { PrescriptionMapDoc } from './prescriptionMapTypes';

type Props = {
  maps: PrescriptionMapDoc[];
  paddockName: (id: string) => string;
  selectedId: string | null;
  canEdit: boolean;
  busyId: string | null;
  onOpen: (id: string) => void;
  onDelete: (map: PrescriptionMapDoc) => void;
};

function MapRow({
  map,
  selected,
  canEdit,
  busy,
  onOpen,
  onDelete,
}: {
  map: PrescriptionMapDoc;
  selected: boolean;
  canEdit: boolean;
  busy: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const detail = [map.productLabel, map.rateUnit].filter(Boolean).join(' · ');
  return (
    <li className={`flex items-center gap-2 px-2 py-2 ${selected ? 'bg-orange-50' : ''}`}>
      <button type="button" className="flex-1 text-left min-w-0 hover:underline" onClick={onOpen}>
        <span className="block truncate">{map.name}</span>
        {detail && <span className="block text-xs text-slate-500 truncate">{detail}</span>}
      </button>
      {canEdit && (
        <button
          type="button"
          className="p-1.5 text-red-600 hover:bg-red-50 rounded disabled:opacity-40"
          disabled={busy}
          aria-label={`Delete ${map.name}`}
          onClick={onDelete}
        >
          <Trash2 className="w-4 h-4" />
        </button>
      )}
    </li>
  );
}

export function RxMapsLibrary({
  maps,
  paddockName,
  selectedId,
  canEdit,
  busyId,
  onOpen,
  onDelete,
}: Props) {
  const groups = groupRxMapsByPaddock(maps, paddockName);
  const references = referenceLibraryMaps(maps);

  return (
    <div className="rounded-xl border bg-slate-50 p-3 space-y-3">
      <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
        <FolderOpen className="w-4 h-4" />
        {RX_MAPS_FOLDER}
      </h3>
      {groups.length === 0 ? (
        <p className="text-xs text-slate-500">No saved maps yet. Use Save to add one here.</p>
      ) : (
        groups.map((group) => (
          <div key={group.key}>
            <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 px-1 mb-1">
              {group.title}
            </h4>
            <ul className="max-h-40 overflow-y-auto divide-y bg-white rounded-lg border text-sm">
              {group.maps.map((map) => (
                <MapRow
                  key={map.id}
                  map={map}
                  selected={map.id === selectedId}
                  canEdit={canEdit}
                  busy={busyId === map.id}
                  onOpen={() => onOpen(map.id)}
                  onDelete={() => onDelete(map)}
                />
              ))}
            </ul>
          </div>
        ))
      )}
      {references.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 px-1 mb-1">
            Reference layers
          </h4>
          <ul className="max-h-32 overflow-y-auto divide-y bg-white rounded-lg border text-sm">
            {references.map((map) => (
              <MapRow
                key={map.id}
                map={map}
                selected={map.id === selectedId}
                canEdit={canEdit}
                busy={busyId === map.id}
                onOpen={() => onOpen(map.id)}
                onDelete={() => onDelete(map)}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

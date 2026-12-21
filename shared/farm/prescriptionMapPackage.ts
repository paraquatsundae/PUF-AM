import pluginJson from '../../plugins/prescription_map/plugin.json';
import { loadFirstPartyPackManifest } from './firstPartyPack';

export const PRESCRIPTION_MAP_PACK_ID = 'prescription_map' as const;

const loaded = loadFirstPartyPackManifest(pluginJson, PRESCRIPTION_MAP_PACK_ID);
export const prescriptionMapManifest = loaded.manifest;
export const prescriptionMapModules = loaded.modules;
export const PRESCRIPTION_MAP_PRIMARY_PATH = loaded.manifest.primaryPath as string;
export const PRESCRIPTION_MAP_SETTINGS_OWNED_KEYS = loaded.manifest.settingsOwnedKeys ?? [];
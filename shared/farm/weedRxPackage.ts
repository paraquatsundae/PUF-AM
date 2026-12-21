import pluginJson from '../../plugins/weed_rx/plugin.json';
import { loadFirstPartyPackManifest } from './firstPartyPack';

export const WEED_RX_PACK_ID = 'weed_rx' as const;

const loaded = loadFirstPartyPackManifest(pluginJson, WEED_RX_PACK_ID);
export const weedRxManifest = loaded.manifest;
export const weedRxModules = loaded.modules;
export const WEED_RX_PRIMARY_PATH = loaded.manifest.primaryPath as string;
export const WEED_RX_SETTINGS_OWNED_KEYS = loaded.manifest.settingsOwnedKeys ?? [];

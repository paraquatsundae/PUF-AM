/**
 * Farm pack for the paddock books. Not a crop pack.
 *
 * Catalog row lives in `farmPacks.ts`. Plans/FINANCIALS_AND_INPUTS.md
 */
import pluginJson from '../../plugins/financials/plugin.json';
import { loadFirstPartyPackManifest } from './firstPartyPack';

export const FINANCIALS_PACK_ID = 'financials' as const;

const loaded = loadFirstPartyPackManifest(pluginJson, FINANCIALS_PACK_ID, 'farm');
export const financialsManifest = loaded.manifest;
export const financialsModules = loaded.modules;
export const FINANCIALS_PRIMARY_PATH = loaded.manifest.primaryPath as string;
export const FINANCIALS_SETTINGS_OWNED_KEYS = loaded.manifest.settingsOwnedKeys ?? [];

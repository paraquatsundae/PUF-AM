import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCropPack } from '../shared/farm/cropPacks';
import { parsePluginPackageManifestJson } from '../shared/farm/pluginPackage';
import {
  PRESCRIPTION_MAP_PACK_ID,
  PRESCRIPTION_MAP_PRIMARY_PATH,
  PRESCRIPTION_MAP_SETTINGS_OWNED_KEYS,
  prescriptionMapManifest,
  prescriptionMapModules,
} from '../shared/farm/prescriptionMapPackage';

describe('prescription map package', () => {
  it('loads plugin.json as the catalog source of truth', () => {
    const text = readFileSync(resolve('plugins/prescription_map/plugin.json'), 'utf8');
    const parsed = parsePluginPackageManifestJson(text);
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    expect(parsed.manifest.id).toBe(PRESCRIPTION_MAP_PACK_ID);
    expect(prescriptionMapManifest).toEqual(parsed.manifest);
    expect(prescriptionMapModules).toEqual(['prescription']);
    expect(PRESCRIPTION_MAP_PRIMARY_PATH).toBe('/prescription-maps');
    expect(PRESCRIPTION_MAP_SETTINGS_OWNED_KEYS).toEqual([]);
    expect(prescriptionMapManifest.settingsDocId).toBeNull();
  });

  it('registers in the crop catalog', () => {
    const pack = getCropPack('prescription_map');
    expect(pack.label).toBe('Prescription maps');
    expect(pack.modules).toEqual(['prescription']);
    expect(pack.primaryPath).toBe('/prescription-maps');
  });
});
/**
 * Pack module grant helpers. Catalog rows stay in `cropPackCatalog.ts`.
 * Import via `cropPacks.ts`.
 */

import {
  OPTIONAL_MODULES,
  resolveFarmEnabledModules,
  type FarmModuleId,
} from '../auth/farmModules';
import { FARM_PACKS } from './farmPacks';
import {
  CROP_PACKS,
  allPackModuleIds,
  getInstallablePack,
  isPackActive,
  isPackInstalled,
  type FarmCropPacksMap,
  type InstallablePackDef,
  type InstallablePackId,
} from './cropPackCatalog';

/** Optional ops modules that are not owned by any crop pack. */
export function optionalOpsModules(): FarmModuleId[] {
  const packOwned = new Set(allPackModuleIds());
  return OPTIONAL_MODULES.filter((id) => !packOwned.has(id));
}

/** Pack modules to show on Farm Modules — from installed packs only. */
export function installedPackModuleRows(packs: FarmCropPacksMap): Array<{
  moduleId: FarmModuleId;
  pack: InstallablePackDef;
  active: boolean;
}> {
  const rows: Array<{ moduleId: FarmModuleId; pack: InstallablePackDef; active: boolean }> = [];
  for (const pack of [...CROP_PACKS, ...FARM_PACKS]) {
    if (!isPackInstalled(packs, pack.id)) continue;
    const active = isPackActive(packs, pack.id);
    for (const moduleId of pack.modules) {
      rows.push({ moduleId, pack, active });
    }
  }
  return rows;
}

export function withPackModules(
  modules: FarmModuleId[],
  packId: InstallablePackId
): FarmModuleId[] {
  const pack = getInstallablePack(packId);
  return resolveFarmEnabledModules([...modules, ...pack.modules]);
}

export function withoutPackModules(
  modules: FarmModuleId[],
  packId: InstallablePackId
): FarmModuleId[] {
  const ban = new Set(getInstallablePack(packId).modules);
  return resolveFarmEnabledModules(modules.filter((m) => !ban.has(m)));
}

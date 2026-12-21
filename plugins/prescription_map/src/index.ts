import { IconMap2 } from '@tabler/icons-react';
import type { CropPackUiRegistration } from '../../../src/packs/types';
import {
  PRESCRIPTION_MAP_PACK_ID,
  PRESCRIPTION_MAP_PRIMARY_PATH,
} from '../../../shared/farm/prescriptionMapPackage';
import { lazyWithRetry } from '../../../src/lib/lazyWithRetry';

const PrescriptionMapsPage = lazyWithRetry(() =>
  import('./PrescriptionMaps').then((m) => ({ default: m.PrescriptionMaps }))
);

export const packUi: CropPackUiRegistration = {
  packId: PRESCRIPTION_MAP_PACK_ID,
  routes: [
    {
      path: PRESCRIPTION_MAP_PRIMARY_PATH.replace(/^\//, ''),
      moduleId: 'prescription',
      Page: PrescriptionMapsPage,
    },
  ],
  navItems: [
    {
      groupId: 'crop',
      section: 'plan',
      name: 'Prescription maps',
      href: PRESCRIPTION_MAP_PRIMARY_PATH,
      icon: IconMap2,
      moduleId: 'prescription',
    },
  ],
  surfaces: {},
};

export { PRESCRIPTION_MAP_PRIMARY_PATH } from '../../../shared/farm/prescriptionMapPackage';
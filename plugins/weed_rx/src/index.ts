import { IconLeaf } from '@tabler/icons-react';
import type { CropPackUiRegistration } from '../../../src/packs/types';
import { WEED_RX_PACK_ID, WEED_RX_PRIMARY_PATH } from '../../../shared/farm/weedRxPackage';
import { PRESCRIPTION_MAP_PRIMARY_PATH } from '../../../shared/farm/prescriptionMapPackage';
import { lazyWithRetry } from '../../../src/lib/lazyWithRetry';

const WeedRxPage = lazyWithRetry(() => import('./WeedRx').then((m) => ({ default: m.WeedRx })));

export const packUi: CropPackUiRegistration = {
  packId: WEED_RX_PACK_ID,
  routes: [
    {
      path: WEED_RX_PRIMARY_PATH.replace(/^\//, ''),
      moduleId: 'weed_rx',
      Page: WeedRxPage,
    },
  ],
  navItems: [
    {
      groupId: 'crop',
      section: 'plan',
      parentHref: PRESCRIPTION_MAP_PRIMARY_PATH,
      name: 'Weed RX',
      href: WEED_RX_PRIMARY_PATH,
      icon: IconLeaf,
      moduleId: 'weed_rx',
    },
  ],
  surfaces: {},
};

export { WEED_RX_PRIMARY_PATH } from '../../../shared/farm/weedRxPackage';

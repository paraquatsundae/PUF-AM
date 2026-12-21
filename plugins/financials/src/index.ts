/**
 * Financials farm pack. Route and Records nav item.
 * Plans/FINANCIALS_AND_INPUTS.md
 */
import { IconChartLine } from '@tabler/icons-react';
import type { FarmPackUiRegistration } from '../../../src/packs/types';
import {
  FINANCIALS_PACK_ID,
  FINANCIALS_PRIMARY_PATH,
} from '../../../shared/farm/financialsPackage';
import { lazyWithRetry } from '../../../src/lib/lazyWithRetry';

const Financials = lazyWithRetry(() =>
  import('./Financials').then((m) => ({ default: m.Financials }))
);

const path = FINANCIALS_PRIMARY_PATH.replace(/^\//, '');

export const packUi: FarmPackUiRegistration = {
  packId: FINANCIALS_PACK_ID,
  routes: [
    {
      path,
      moduleId: 'financials',
      Page: Financials,
    },
  ],
  navItems: [
    {
      groupId: 'records',
      name: 'Financials',
      href: FINANCIALS_PRIMARY_PATH,
      icon: IconChartLine,
      moduleId: 'financials',
    },
  ],
  surfaces: {},
};

export { FINANCIALS_PRIMARY_PATH } from '../../../shared/farm/financialsPackage';

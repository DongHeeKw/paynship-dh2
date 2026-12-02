import { afterEach, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ReactNode } from 'react';
import PurchasePage from '../page';

const requestHeaders = vi.hoisted(() => vi.fn());
vi.mock('next/headers', () => ({ headers: requestHeaders }));
vi.mock('@/components/site/SiteShell', () => ({ default: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock('@/components/purchases/PurchaseForm', () => ({ default: ({ networkCountry }: { networkCountry: string }) => <output data-country={networkCountry} /> }));
afterEach(() => { vi.unstubAllEnvs(); requestHeaders.mockReset(); });

it('derives each order hint from its own server request without sharing another visitor’s country', async () => {
  vi.stubEnv('VERCEL', '1'); vi.stubEnv('PAYNSHIP_COUNTRY_PROVIDER', undefined);
  requestHeaders.mockResolvedValueOnce(new Headers({ 'x-vercel-ip-country': 'JP' }))
    .mockResolvedValueOnce(new Headers({ 'x-vercel-ip-country': 'US' }));
  expect(renderToStaticMarkup(await PurchasePage())).toContain('data-country="JP"');
  expect(renderToStaticMarkup(await PurchasePage())).toContain('data-country="US"');
  expect(requestHeaders).toHaveBeenCalledTimes(2);
});

it('does not trust a country header on an unconfigured local or direct origin', async () => {
  vi.stubEnv('VERCEL', undefined); vi.stubEnv('PAYNSHIP_COUNTRY_PROVIDER', undefined);
  requestHeaders.mockResolvedValue(new Headers({ 'x-vercel-ip-country': 'JP', 'cf-ipcountry': 'US' }));
  expect(renderToStaticMarkup(await PurchasePage())).toContain('data-country=""');
});

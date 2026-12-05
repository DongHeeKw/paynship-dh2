import references from './references.json';
import { validateProductUrl } from '@/lib/purchases/product-url';

function referenceKey(input: string): string {
  const url = new URL(validateProductUrl(input.trim()));
  if (url.hostname === 'www.yes24.com') url.pathname = url.pathname.toLowerCase();
  url.pathname = url.pathname.replace(/\/$/, '');
  url.searchParams.sort();
  return url.href;
}

const byListing = new Map(references.items.map(item => [referenceKey(item.sourceUrl), item]));

/** Display-only catalog context. This does not verify a SKU, price, stock or import eligibility. */
export function findCatalogReference(sourceUrl: string) {
  try { return byListing.get(referenceKey(sourceUrl)) ?? null; }
  catch { return null; }
}

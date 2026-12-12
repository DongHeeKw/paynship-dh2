import { expect, it } from 'vitest';
import references from '../references.json';
import { findCatalogReference } from '../reference';

it('matches each catalog listing to its own reference without confusing same-seller products', () => {
  for (const item of references.items) expect(findCatalogReference(item.sourceUrl)?.id, item.sourceUrl).toBe(item.id);
});

it('recognises supported URL spelling and tracking variations', () => {
  expect(findCatalogReference(' https://www.yes24.com/Product/Goods/89376511/?utm_source=example#details ')?.id).toBe('iconic-notebook');
  expect(findCatalogReference('https://www.romand.co.kr/product/detail.html?utm_source=example&product_no=958')?.id).toBe('romand-tint');
});

it('does not associate a different seller, product, artist or variant with a known photo', () => {
  for (const url of [
    'https://roundlab.co.kr/product/detail.html?product_no=958',
    'https://www.romand.co.kr/product/detail.html?product_no=959',
    'https://shop.weverse.io/ko/shop/KRW/artists/8/sales/13690',
    'https://www.yes24.com/product/goods/89376511?itemId=123',
  ]) expect(findCatalogReference(url), url).toBeNull();
});

it('returns no reference for empty, unknown or unsafe links', () => {
  for (const url of ['', 'not a URL', 'https://www.musinsa.com/products/123',
    'https://www.yes24.com.evil.invalid/product/goods/89376511',
    'https://user:password@www.yes24.com/product/goods/89376511',
    'http://www.yes24.com/product/goods/89376511',
    'https://www.romand.co.kr/product/detail.html?product_no=958&product_no=959',
  ]) expect(findCatalogReference(url), url).toBeNull();
});

import { expect, test } from '@playwright/test';

test('Discover Korea opens on product photos without the removed directory or search', async ({ page }, testInfo) => {
  await page.goto('/products');
  await expect(page.locator('.products-page input, .products-page form')).toHaveCount(0);
  await expect(page.getByLabel('Shopping destination')).toHaveCount(0);
  await expect(page.getByText(/^Ship to$/i)).toHaveCount(0);
  await expect(page.getByText(/Choose your destination/i)).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /Shop by category|Brands & stores/i })).toHaveCount(0);
  await expect(page.getByRole('navigation', { name: 'Shopping categories' })).toHaveCount(0);
  await expect(page.locator('.store-card, .store-directory')).toHaveCount(0);
  await expect(page.locator('.product-card')).toHaveCount(4);
  const photos = page.locator('.product-photo img');
  await expect.poll(() => photos.evaluateAll(images => images.every(image => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 100))).toBe(true);
  // Merchandise must appear in the first viewport, before any scrolling.
  await expect(photos.first()).toBeInViewport({ ratio: 0.25 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('discover-merchandise.png'), fullPage: true, scale: 'css' });
});

test('compact product categories remain bookmarkable and drop retired search filters', async ({ page }) => {
  await page.goto('/products?q=Olive+Young&page=2');
  await expect(page.locator('.products-toolbar').getByRole('status')).toHaveText('Showing 5–8 of 8');
  const category = page.getByRole('combobox', { name: 'Category', exact: true });
  await category.selectOption('beauty');
  await expect(page).toHaveURL(/\/products\?category=beauty$/);
  await expect(page.locator('.product-card')).toHaveCount(2);
  await page.reload();
  await expect(category).toHaveValue('beauty');
  await page.goBack();
  await expect(page.locator('.products-toolbar').getByRole('status')).toHaveText('Showing 5–8 of 8');
  await page.getByRole('button', { name: 'Previous page', exact: true }).click();
  await expect(page).toHaveURL(/\/products$/);
});

test('retired store-only categories return to merchandise and preserve the exact purchase draft', async ({ page }, testInfo) => {
  await page.goto('/products?category=fashion&q=SPAO');
  await expect(page.getByRole('combobox', { name: 'Category', exact: true })).toHaveValue('all');
  await expect(page.locator('.product-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Request ICONIC notebook', exact: true }).click();
  await expect(page).toHaveURL(/\/purchase$/);
  await expect(page.getByLabel('Product link', { exact: true })).toHaveValue('https://www.yes24.com/product/goods/89376511');
  const selected = page.getByRole('region', { name: 'Selected product' });
  await expect(selected.getByRole('heading', { name: 'Basic Lined Notebook' })).toBeVisible();
  await expect(selected).toContainText('Sold by YES24');
  await expect.poll(() => selected.getByRole('img').evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 100)).toBe(true);
  await expect(page.getByLabel('Destination country', { exact: true })).toHaveValue('');
  await page.getByLabel('Destination country', { exact: true }).selectOption('JP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('selected-product-order.png'), fullPage: true, scale: 'css' });
  await page.goBack();
  await page.getByRole('button', { name: 'Request rom&nd tint', exact: true }).click();
  await expect(page).toHaveURL(/\/purchase$/);
  await expect(page.getByLabel('Product link', { exact: true })).toHaveValue('https://www.romand.co.kr/product/detail.html?product_no=958');
  await expect(selected.getByRole('heading', { name: 'The Juicy Lasting Tint' })).toBeVisible();
  await expect(selected).not.toContainText('Basic Lined Notebook');
  await expect(page.getByLabel('Destination country', { exact: true })).toHaveValue('JP');
});

test('local browsing ignores spoofed edge country headers and leaves order selection editable', async ({ page }) => {
  await page.setExtraHTTPHeaders({ 'x-vercel-ip-country': 'JP', 'cf-ipcountry': 'US' });
  await page.goto('/purchase');
  const country = page.getByLabel('Destination country', { exact: true });
  await expect(country).toHaveValue('');
  await country.selectOption('VN');
  await expect(country).toHaveValue('VN');
});

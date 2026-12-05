// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import PurchaseForm from '@/components/purchases/PurchaseForm';
import { EMPTY_INTAKE_DRAFT, loadIntakeDraft, saveIntakeDraft } from '@/lib/purchases/intake-draft';

const request = vi.hoisted(() => vi.fn());
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock('@/components/purchases/PurchaseClient', () => ({ usePurchaseClient: () => ({ request, navigate: vi.fn(), href: (path: string) => path, preview: false }) }));
vi.mock('@/components/purchases/ProductPreview', () => ({ default: () => null }));
vi.mock('@/components/purchases/CostPreview', () => ({ default: () => null }));
afterEach(() => { cleanup(); sessionStorage.clear(); request.mockReset(); });

it('shows the restored selection, follows edited links, and preserves order details without fetching private data', async () => {
  saveIntakeDraft(sessionStorage, { ...EMPTY_INTAKE_DRAFT, sourceUrl: 'https://www.yes24.com/product/goods/89376511', quantity: 2, options: 'Blue cover', destination: 'JP' });
  render(<PurchaseForm />);
  let summary = within(await screen.findByRole('region', { name: 'Selected product' }));
  expect(summary.getByRole('heading', { name: 'Basic Lined Notebook' })).toBeTruthy();
  expect(summary.getByRole('img').getAttribute('src')).toBe('/images/products/iconic-notebook.jpg');
  expect(summary.getByText('Sold by YES24')).toBeTruthy();
  expect(summary.getByRole('link').getAttribute('href')).toBe('https://www.yes24.com/product/goods/89376511');
  expect(summary.getByText(/Choose a cover colour/)).toBeTruthy();

  fireEvent.change(screen.getByLabelText('Product link'), { target: { value: 'https://www.romand.co.kr/product/detail.html?product_no=958' } });
  summary = within(screen.getByRole('region', { name: 'Selected product' }));
  expect(summary.getByRole('heading', { name: 'The Juicy Lasting Tint' })).toBeTruthy();
  expect(summary.getByRole('img').getAttribute('src')).toBe('/images/products/romand-tint.jpg');
  expect(screen.queryByText('Basic Lined Notebook')).toBeNull();
  expect(loadIntakeDraft(sessionStorage)).toMatchObject({ quantity: 2, options: 'Blue cover', destination: 'JP' });

  fireEvent.change(screen.getByLabelText('Product link'), { target: { value: 'https://www.musinsa.com/products/123' } });
  expect(screen.queryByRole('region', { name: 'Selected product' })).toBeNull();
  expect(screen.queryByRole('img')).toBeNull();
  expect(request).not.toHaveBeenCalled();
});

// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { EMPTY_INTAKE_DRAFT, loadIntakeDraft, saveIntakeDraft } from '@/lib/purchases/intake-draft';
import { useProductDraft } from '../useProductDraft';

const push = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));
vi.mock('@/components/purchases/PurchaseClient', () => ({ usePurchaseClient: () => ({ href: (path: string) => path }) }));
const item = { sourceUrl: 'https://www.yes24.com/product/goods/89376511', category: 'other', name: 'Basic Lined Notebook' };
beforeEach(() => { sessionStorage.clear(); push.mockReset(); });
afterEach(cleanup);

it('opens the order without asking for a country while browsing', () => {
  const hook = renderHook(useProductDraft);
  act(() => hook.result.current.prepare(item));
  expect(loadIntakeDraft(sessionStorage)).toMatchObject({ sourceUrl: item.sourceUrl, options: item.name, destination: '' });
  expect(push).toHaveBeenCalledWith('/purchase');
});

it('retains the customer’s existing order country when choosing another item', () => {
  saveIntakeDraft(sessionStorage, { ...EMPTY_INTAKE_DRAFT, destination: 'JP' });
  const hook = renderHook(useProductDraft);
  act(() => hook.result.current.prepare(item));
  expect(loadIntakeDraft(sessionStorage)).toMatchObject({ sourceUrl: item.sourceUrl, options: item.name, destination: 'JP' });
});

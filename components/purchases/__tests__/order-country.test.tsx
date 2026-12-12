// @vitest-environment jsdom
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import PurchaseForm from '../PurchaseForm';
import { EMPTY_INTAKE_DRAFT, loadIntakeDraft, saveIntakeDraft } from '@/lib/purchases/intake-draft';

const state = vi.hoisted(() => ({ user: null as null | { id: string }, request: vi.fn(), navigate: vi.fn() }));
vi.mock('@/contexts/AuthContext', () => ({ useAuth: () => ({ user: state.user, loading: false }) }));
vi.mock('../PurchaseClient', () => ({ usePurchaseClient: () => ({ request: state.request, navigate: state.navigate, href: (path: string) => path, preview: false }) }));
vi.mock('../ProductPreview', () => ({ default: () => null }));
vi.mock('../CostPreview', () => ({ default: () => null }));

beforeEach(() => {
  sessionStorage.clear(); state.user = null; state.request.mockReset(); state.navigate.mockReset();
  saveIntakeDraft(sessionStorage, { ...EMPTY_INTAKE_DRAFT, sourceUrl: 'https://www.yes24.com/product/goods/89376511' });
});
afterEach(cleanup);

it('suggests a network country at order level without persisting it as a customer choice', async () => {
  render(<PurchaseForm networkCountry="JP" />);
  await waitFor(() => expect((screen.getByLabelText('Destination country') as HTMLSelectElement).value).toBe('JP'));
  expect(screen.getByText(/Suggested from your connection/)).toBeTruthy();
  expect(loadIntakeDraft(sessionStorage)?.destination).toBe('');
  expect(state.request).not.toHaveBeenCalled();
});

it('requires an order-level selection when the network country is unknown', async () => {
  render(<PurchaseForm />);
  const select = screen.getByLabelText('Destination country') as HTMLSelectElement;
  await waitFor(() => expect(select.disabled).toBe(false));
  expect(select.value).toBe('');
  expect((screen.getByRole('button', { name: 'Sign in to save this request' }) as HTMLButtonElement).disabled).toBe(true);
  fireEvent.change(select, { target: { value: 'JP' } });
  expect((screen.getByRole('button', { name: 'Sign in to save this request' }) as HTMLButtonElement).disabled).toBe(false);
});

it('preserves the reviewed suggestion when the customer proceeds to sign in', async () => {
  render(<PurchaseForm networkCountry="JP" />);
  fireEvent.click(screen.getByRole('button', { name: 'Sign in to save this request' }));
  expect(state.navigate).toHaveBeenCalledWith('/login?next=/purchase');
  expect(loadIntakeDraft(sessionStorage)?.destination).toBe('JP');
});

it('keeps the customer correction when network data changes or the customer clears the field', async () => {
  const view = render(<PurchaseForm networkCountry="JP" />);
  const select = screen.getByLabelText('Destination country') as HTMLSelectElement;
  fireEvent.change(select, { target: { value: 'CN' } });
  view.rerender(<PurchaseForm networkCountry="US" />);
  expect(select.value).toBe('CN');
  expect(loadIntakeDraft(sessionStorage)?.destination).toBe('CN');
  fireEvent.change(select, { target: { value: '' } });
  expect(select.value).toBe('');
});

it('lets a late saved address replace only an automatic suggestion', async () => {
  state.user = { id: 'owned-customer' };
  let resolveProfile!: (value: unknown) => void;
  state.request.mockReturnValue(new Promise(resolve => { resolveProfile = resolve; }));
  render(<PurchaseForm networkCountry="US" />);
  expect((screen.getByLabelText('Destination country') as HTMLSelectElement).value).toBe('US');
  resolveProfile({ profile: { country: 'JP', fullName: 'Sample Customer', city: 'Tokyo' } });
  await waitFor(() => expect((screen.getByLabelText('Destination country') as HTMLSelectElement).value).toBe('JP'));
  expect(loadIntakeDraft(sessionStorage)?.destination).toBe('');
});

it('never replaces an edited country with a late saved address', async () => {
  state.user = { id: 'owned-customer' };
  let resolveProfile!: (value: unknown) => void;
  state.request.mockReturnValue(new Promise(resolve => { resolveProfile = resolve; }));
  render(<PurchaseForm networkCountry="US" />);
  fireEvent.change(screen.getByLabelText('Destination country'), { target: { value: 'CN' } });
  resolveProfile({ profile: { country: 'JP', fullName: 'Sample Customer', city: 'Tokyo' } });
  await screen.findByText(/Your selected destination differs/);
  expect((screen.getByLabelText('Destination country') as HTMLSelectElement).value).toBe('CN');
  expect((screen.getByRole('button', { name: 'Submit request' }) as HTMLButtonElement).disabled).toBe(true);
});

it('sends the country shown at the order as an expectation for server verification', async () => {
  state.user = { id: 'owned-customer' };
  state.request.mockResolvedValueOnce({ profile: { country: 'JP', fullName: 'Sample Customer', city: 'Tokyo' } })
    .mockResolvedValueOnce({ request: { id: 'created-request' } });
  render(<PurchaseForm networkCountry="US" />);
  const button = screen.getByRole('button', { name: 'Submit request' }) as HTMLButtonElement;
  await waitFor(() => expect(button.disabled).toBe(false));
  fireEvent.click(button);
  await waitFor(() => expect(state.navigate).toHaveBeenCalledWith('/orders/created-request'));
  const [, init] = state.request.mock.calls.find(([path]) => path === '/api/purchases')!;
  expect(JSON.parse(init.body)).toMatchObject({ expectedDestination: 'JP' });
  expect(JSON.parse(init.body)).not.toHaveProperty('destination');
});

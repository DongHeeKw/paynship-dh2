import test from 'node:test';
import assert from 'node:assert/strict';
import { simulatedShopify } from './provider.mjs';

test('the payment simulator validates totals and binds paid evidence to the exact draft', () => {
  const provider = simulatedShopify();
  const created = provider({ query: 'mutation PurchasePayment', variables: { input: { customAttributes: [{ key: 'purchase_request_id', value: 'sample-id' }], lineItems: [{ originalUnitPriceWithCurrency: { amount: '12.34', currencyCode: 'USD' }, quantity: 1 }] } } });
  const draft = created.data.draftOrderCreate.draftOrder;
  assert.equal(draft.totalPriceSet.presentmentMoney.amount, '12.34');
  assert.equal(provider({ query: 'query VerifyPurchasePayment', variables: { id: draft.id } }).data.draftOrder.order, null);
  provider.pay(draft.id, '2026-10-18T00:00:00.000Z');
  const paid = provider({ query: 'query VerifyPurchasePayment', variables: { id: draft.id } }).data.draftOrder;
  assert.equal(paid.order.transactions[0].test, true);
  assert.equal(paid.customAttributes[0].value, 'sample-id');
  assert.equal(provider({ query: 'query VerifyPurchasePayment', variables: { id: 'unknown' } }).data.draftOrder, null);
  assert.throws(() => provider({ query: 'unknown' }), /Unsupported/);
});

test('a failed response after draft creation leaves one inspectable draft for reconciliation', () => {
  const provider = simulatedShopify();
  provider.failNextCreationResponse();
  const payload = { query: 'mutation PurchasePayment', variables: { input: { customAttributes: [], lineItems: [{ originalUnitPriceWithCurrency: { amount: '18.50' }, quantity: 1 }] } } };
  assert.throws(() => provider(payload), error => error.status === 503);
  const [draft] = provider.inspect();
  assert.equal(provider.inspect().length, 1);
  assert.equal(provider({ query: 'query VerifyPurchasePayment', variables: { id: draft.id } }).data.draftOrder.id, draft.id);
  assert.equal(draft.order, null);
  assert.doesNotThrow(() => provider(payload));
});

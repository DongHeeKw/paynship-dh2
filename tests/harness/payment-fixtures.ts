import type { APIRequestContext } from '@playwright/test';
import { config, DESTINATIONS, login, operator, responseJson, db, profile, purchaseInput, review, historicalNow } from './helpers';

export async function quotedPayment(actor: string) {
  const customer = (await login(actor)).api; const admin = await operator();
  await responseJson(await customer.put('/api/delivery-profile', { data: profile(DESTINATIONS.find(x => x.id === 'texas')!) }), 200);
  let row = (await responseJson(await customer.post('/api/purchases', { data: purchaseInput() }), 201)).request;
  row = (await responseJson(await admin.patch(`/api/admin/purchases/${row.id}`, { data: { action: 'quote', version: row.version, review: review(historicalNow()) } }), 200)).request;
  return { customer, admin, row };
}

export async function providerControl(api: APIRequestContext, action: string, data: unknown = {}) {
  return responseJson(await api.post(`/__provider/${action}`, { headers: { 'x-harness-key': config.controlKey }, data }), 200);
}

export async function syntheticPaidEvent(api: APIRequestContext, row: any, paidAt: string) {
  const stored = await db.purchaseRequest.findUniqueOrThrow({ where: { id: row.id } });
  const paid = await providerControl(api, 'pay', { id: stored.paymentDraftId, paidAt });
  return { id: paid.order.id.split('/').at(-1), financial_status: 'paid',
    total_price_set: { presentment_money: { currency_code: 'USD', amount: (row.quote.totalCents / 100).toFixed(2) } },
    note_attributes: [{ name: 'purchase_request_id', value: row.id }, { name: 'purchase_quote_version', value: String(row.quote.quoteVersion) }] };
}

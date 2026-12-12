/** Deliberately synthetic wire contract. Never contacts Shopify or creates a real order. */
export function simulatedShopify() {
  const drafts = new Map(); let sequence = 1000; let failNextResponse = false;
  function handle(payload) {
    if (payload.query?.includes('mutation PurchasePayment')) {
      const input = payload.variables.input;
      const cents = input.lineItems.reduce((sum, item) => sum + Math.round(Number(item.originalUnitPriceWithCurrency.amount) * 100) * item.quantity, 0);
      const id = ++sequence;
      const draft = { id: `gid://shopify/DraftOrder/${id}`, invoiceUrl: `https://paynship-harness.myshopify.com/invoice/${id}`,
        customAttributes: input.customAttributes, totalPriceSet: { presentmentMoney: { amount: (cents / 100).toFixed(2), currencyCode: 'USD' } }, order: null };
      drafts.set(draft.id, draft);
      if (failNextResponse) { failNextResponse = false; throw Object.assign(new Error('Synthetic response failure after creation'), { status: 503 }); }
      return { data: { draftOrderCreate: { userErrors: [], draftOrder: draft } } };
    }
    if (payload.query?.includes('query VerifyPurchasePayment')) return { data: { draftOrder: drafts.get(payload.variables.id) ?? null } };
    throw new Error('Unsupported synthetic provider operation');
  }
  handle.pay = (id, paidAt) => {
    const draft = drafts.get(id); if (!draft) throw new Error('Unknown synthetic draft');
    draft.order = { id: `gid://shopify/Order/${id.split('/').at(-1)}`, fullyPaid: true, displayFinancialStatus: 'PAID', cancelledAt: null,
      totalPriceSet: structuredClone(draft.totalPriceSet), transactions: [{ status: 'SUCCESS', kind: 'SALE', processedAt: paidAt, test: true }] };
    return structuredClone(draft);
  };
  handle.failNextCreationResponse = () => { failNextResponse = true; };
  handle.inspect = () => structuredClone([...drafts.values()]);
  return handle;
}

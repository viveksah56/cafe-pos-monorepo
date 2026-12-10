export function settlementOutletScope(outletSlug: string) {
  return {
    tender: { outlet_slug: outletSlug, bills: { orders: { outlet_slug: outletSlug } } },
    refund: { outlet_slug: outletSlug, invoices: { orders: { outlet_slug: outletSlug } } },
  };
}

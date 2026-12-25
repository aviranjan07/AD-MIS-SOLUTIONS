// Offline-only arithmetic. A price book must be explicitly approved by its owner.
function minor(amount) {
  if (!Number.isSafeInteger(amount) || amount < 0) throw new RangeError("Invalid minor units");
  return amount;
}

export function calculate(book, selections, terms = {}) {
  const seen = new Set();
  const totals = { once: 0, recurring: 0 };
  for (const {id, quantity} of selections) {
    if (typeof id !== "string" || !id || !Object.hasOwn(book,id) || seen.has(id))
      throw new Error("Unknown or duplicate item");
    seen.add(id);
    const item = book[id];
    if (item.approved !== true || !["once","recurring"].includes(item.period))
      throw new Error("Approval or billing period missing");
    if (!Number.isSafeInteger(quantity) || quantity < 1 || !item.quantities.includes(quantity))
      throw new RangeError("Invalid quantity");
    // Optional features have their own identifiers and approval.
    totals[item.period] = minor(totals[item.period] + minor(minor(item.baseMinor) * quantity));
  }
  for (const period of Object.keys(totals)) {
    if (!Object.hasOwn(terms,period)) continue;
    const {approved,discountMinor=0,taxBasisPoints=0}=terms[period];
    if (approved !== true) throw new Error("Unapproved terms");
    const taxable = minor(totals[period] - minor(discountMinor));
    const tax = (BigInt(taxable)*BigInt(minor(taxBasisPoints))+5000n)/10000n;
    totals[period] = minor(taxable + Number(tax));
  }
  return totals;
}

export function formatINR(value) {
  return new Intl.NumberFormat("en-IN",{style:"currency",currency:"INR"}).format(minor(value)/100);
}

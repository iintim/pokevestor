export function PriceStatus({ priced }: { priced: boolean }) {
  if (priced) return null;
  return <span className="price-status price-status--empty">Unpriced</span>;
}

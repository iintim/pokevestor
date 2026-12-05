export function PriceStatus({ priced }: { priced: boolean }) {
  if (priced) {
    return <span className="price-status price-status--ok">Free price</span>;
  }
  return <span className="price-status price-status--empty">Unpriced · No free feed</span>;
}

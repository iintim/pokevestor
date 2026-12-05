export function PriceStatus({ priced }: { priced: boolean }) {
  if (priced) {
    return <span className="chip chip-teal">Free price</span>;
  }
  return <span className="chip chip-muted">Unpriced · No free feed</span>;
}

import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>PokeVestor · Not financial advice · Free CardCorpus market data</p>
        <p>
          Card data and free market snapshots from{" "}
          <a href="https://www.cardcorpus.com/" rel="noreferrer" target="_blank">
            CardCorpus
          </a>{" "}
          (CC BY 4.0). FX via Frankfurter / ECB. Built by Tim Tran.
        </p>
        <p className="site-footer__links">
          <Link href="/methodology">Methodology</Link>
          <Link href="/about">About</Link>
        </p>
      </div>
    </footer>
  );
}

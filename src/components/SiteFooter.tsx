import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="site-footer__inner">
        <p>PokeYield · Not financial advice</p>
        <p>
          Card and price data from{" "}
          <a href="https://www.cardcorpus.com/" rel="noreferrer" target="_blank">
            CardCorpus
          </a>{" "}
          (CC BY 4.0). Currency rates from Frankfurter and the European Central Bank. Built by Tim Tran.
        </p>
        <p className="site-footer__links">
          <Link href="/membership">Membership</Link>
          <Link href="/methodology">How it works</Link>
          <Link href="/about">About</Link>
        </p>
      </div>
    </footer>
  );
}

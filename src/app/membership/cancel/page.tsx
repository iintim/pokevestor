import Link from "next/link";
import { NfaBanner } from "@/components/NfaBanner";
import { requireUsableUser } from "@/lib/accounts/session";

export const metadata = { title: "Checkout canceled" };

export default async function MembershipCancelPage() {
  await requireUsableUser("/membership/cancel");

  return (
    <section className="account-page" style={{ maxWidth: "40rem" }}>
      <p className="eyebrow">Membership</p>
      <h1 className="mt-2 text-3xl font-bold">Checkout canceled</h1>
      <div className="mt-5">
        <NfaBanner />
      </div>
      <p className="muted mt-4">
        No membership payment was taken. Free accounts keep the V1 ranking, a wishlist, and a portfolio. Email alerts stay
        with membership.
      </p>
      <div className="account-actions__row mt-5">
        <Link href="/dashboard" className="btn btn-gold">
          Back to dashboard
        </Link>
        <Link href="/" className="btn btn-ghost">
          View picks
        </Link>
      </div>
    </section>
  );
}

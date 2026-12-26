import Link from "next/link";
import { EmailSetupNotice } from "@/components/EmailSetupNotice";
import { MembershipLockNotice } from "@/components/MembershipLockNotice";
import { WishlistList } from "@/components/CollectionLists";
import { checkPriceAlertsForUser } from "@/lib/accounts/alerts";
import { listWishlist } from "@/lib/accounts/collections";
import { getCurrentUser } from "@/lib/accounts/session";
import { accountIsUsable } from "@/lib/accounts/users";
import { getActiveCurrency } from "@/lib/currency";
import { getMembershipForUser } from "@/lib/billing/membership";
import { membershipUnlocksAlerts } from "@/lib/billing/status";
import { redirect } from "next/navigation";

export const metadata = { title: "Manage email alerts" };

export default async function ManageEmailAlertsPage() {
  const user = await getCurrentUser();

  if (!user) {
    return (
      <section className="account-page account-page--wide">
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-bold">Manage email alerts</h1>
        <p className="muted mt-2">
          Members can review, change, or remove email alerts on wishlist cards.
        </p>
        <div className="empty-state mt-5">
          <MembershipLockNotice feature="Email price alerts" signedIn={false} />
        </div>
        <p className="muted mt-4">
          <Link href="/login?next=/account/alerts">Log in</Link>
          {" · "}
          <Link href="/membership">See membership</Link>
        </p>
      </section>
    );
  }

  if (!accountIsUsable(user)) redirect("/verify");

  const membership = await getMembershipForUser(user.id);
  const isMember = membershipUnlocksAlerts(membership?.status, membership?.complimentary);
  const currency = await getActiveCurrency();

  if (!isMember) {
    return (
      <section className="account-page account-page--wide">
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-bold">Manage email alerts</h1>
        <p className="muted mt-2">
          Members can review, change, or remove email alerts on wishlist cards.
        </p>
        <div className="empty-state mt-5">
          <MembershipLockNotice feature="Email price alerts" signedIn />
        </div>
        <p className="muted mt-4">
          <Link href="/dashboard">Back to dashboard</Link>
        </p>
      </section>
    );
  }

  await checkPriceAlertsForUser(user.id);
  const items = (await listWishlist(user.id)).filter((item) => item.hasAlert);

  return (
    <section className="account-page account-page--wide">
      <p className="eyebrow">Account</p>
      <h1 className="mt-2 text-3xl font-bold">Manage email alerts</h1>
      <p className="muted mt-2">
        These are the email alerts set on your wishlist cards. You can change the alert type or target price, or remove
        an alert.
      </p>
      <div className="mt-5">
        <EmailSetupNotice user={user} />
      </div>
      {!user.emailVerified ? (
        <div className="empty-state mt-5">
          <p>Verify an email to manage price alerts.</p>
        </div>
      ) : items.length === 0 ? (
        <div className="empty-state mt-5">
          <p>No email alerts are set yet. Add a card to your wishlist, then set an alert on that card.</p>
          <p className="mt-2">
            <Link href="/wishlist" className="text-[var(--teal)] underline">
              Open wishlist
            </Link>
          </p>
        </div>
      ) : (
        <div className="mt-5">
          <WishlistList
            items={items}
            currency={currency}
            canSetAlerts
            emailVerified={user.emailVerified}
            hideCardRemove
          />
        </div>
      )}
      <p className="muted mt-4">
        <Link href="/dashboard">Back to dashboard</Link>
        {" · "}
        <Link href="/wishlist">Open wishlist</Link>
      </p>
    </section>
  );
}

import { CollectionSearch } from "@/components/CollectionSearch";
import { EmailSetupNotice } from "@/components/EmailSetupNotice";
import { NfaBanner } from "@/components/NfaBanner";
import { WishlistList } from "@/components/CollectionLists";
import { checkPriceAlertsForUser } from "@/lib/accounts/alerts";
import { listWishlist } from "@/lib/accounts/collections";
import { requireUsableUser } from "@/lib/accounts/session";
import { getActiveCurrency } from "@/lib/currency";

export const metadata = { title: "Wishlist" };

export default async function WishlistPage() {
  const user = await requireUsableUser("/wishlist");
  await checkPriceAlertsForUser(user.id);
  const currency = await getActiveCurrency();
  const items = await listWishlist(user.id);

  return (
    <div>
      <section className="anim-rise">
        <p className="eyebrow">Account</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">Wishlist</h1>
        <p className="muted mt-2 max-w-2xl text-lg">
          Cards you want to watch, with the current site price. Set a target and we email you when the site price
          crosses it.
        </p>
        <div className="mt-5">
          <NfaBanner />
        </div>
        <div className="mt-5">
          <EmailSetupNotice user={user} />
        </div>
      </section>
      <div className="mt-6">
        <CollectionSearch currency={currency} mode="wishlist" />
      </div>
      <div className="mt-4">
        <WishlistList items={items} currency={currency} canSetAlerts={user.emailVerified} />
      </div>
    </div>
  );
}

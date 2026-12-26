import Link from "next/link";
import { UnsubscribeForm } from "@/components/UnsubscribeForm";
import { findUnsubscribeTarget } from "@/lib/marketing/preferences";

export const metadata = { title: "Unsubscribe" };

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";
  const target = token ? await findUnsubscribeTarget(token) : null;

  return (
    <section className="account-page">
      <p className="eyebrow">Email</p>
      <h1 className="mt-2 text-3xl font-bold">Unsubscribe</h1>
      {target ? (
        <>
          <p className="muted mt-2">
            Stop PokeYield marketing emails to {target.email}. Price alerts and account emails are separate.
          </p>
          <div className="panel mt-5 p-5">
            <UnsubscribeForm token={token} />
          </div>
        </>
      ) : (
        <p className="muted mt-2">That unsubscribe link is not valid.</p>
      )}
      <p className="muted mt-4">
        <Link href="/">Back to PokeYield</Link>
      </p>
    </section>
  );
}

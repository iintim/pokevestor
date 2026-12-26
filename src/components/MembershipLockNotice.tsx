import Link from "next/link";

export function MembershipLockNotice({
  feature,
  signedIn,
}: {
  feature: string;
  signedIn: boolean;
}) {
  return (
    <p className="membership-lock" role="status">
      {feature} is locked. Membership is required.{" "}
      <Link href="/membership">See membership</Link>
      {signedIn ? null : (
        <>
          {" "}
          or <Link href="/signup">sign up</Link>
        </>
      )}
      .
    </p>
  );
}

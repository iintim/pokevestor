"use client";

import { useState } from "react";
import { MembershipLockNotice } from "./MembershipLockNotice";

export function LockedPaidAction({
  label,
  feature,
  signedIn,
}: {
  label: string;
  feature: string;
  signedIn: boolean;
}) {
  const [pressed, setPressed] = useState(false);

  return (
    <div className="locked-paid-action">
      <button type="button" className="btn btn-ghost locked-paid-action__btn" onClick={() => setPressed(true)}>
        <span aria-hidden="true">Locked</span>
        {label}
      </button>
      {pressed ? <MembershipLockNotice feature={feature} signedIn={signedIn} /> : null}
    </div>
  );
}

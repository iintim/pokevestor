"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { logoutAction } from "@/app/actions/auth";

function AccountIcon() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="3.25" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M5.5 19.2c.7-3.2 3.3-5 6.5-5s5.8 1.8 6.5 5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function AccountMenu() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="account-menu" ref={rootRef}>
      <button
        type="button"
        className="site-header__account"
        aria-label="Account menu"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((value) => !value)}
      >
        <AccountIcon />
        <span className="site-header__account-label">Account</span>
      </button>
      {open ? (
        <div className="account-menu__panel" id={menuId} role="menu" aria-label="Account">
          <Link
            href="/dashboard"
            className="account-menu__item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Dashboard
          </Link>
          <Link
            href="/account/password"
            className="account-menu__item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Change password
          </Link>
          <Link
            href="/account/username"
            className="account-menu__item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Change username
          </Link>
          <Link
            href="/account/alerts"
            className="account-menu__item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Manage email alerts
          </Link>
          <Link
            href="/account/marketing"
            className="account-menu__item"
            role="menuitem"
            onClick={() => setOpen(false)}
          >
            Marketing preferences
          </Link>
          <form action={logoutAction}>
            <button type="submit" className="account-menu__item account-menu__logout" role="menuitem">
              Log out
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/", label: "Picks" },
  { href: "/search", label: "Search" },
  { href: "/membership", label: "Membership" },
  { href: "/methodology", label: "How it works" },
  { href: "/about", label: "About" },
] as const;

export function SiteNav() {
  const pathname = usePathname() || "/";

  return (
    <>
      {NAV.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : item.href === "/membership"
              ? pathname === "/membership"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`site-header__link${isActive ? " is-active" : ""}`}
          >
            {item.label}
          </Link>
        );
      })}
    </>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";

const links = [
  { label: "How it works", href: "/how-it-works" },
  { label: "Our services", href: "/services" },
  { label: "Food catalogue", href: "/menu" },
  { label: "Pricing", href: "/pricing" },
  { label: "About", href: "/about" },
  { label: "For cooks", href: "/become-a-cook" },
];

export function SiteHeader() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;

    function closeMenu(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    window.addEventListener("keydown", closeMenu);
    return () => window.removeEventListener("keydown", closeMenu);
  }, [isOpen]);

  return (
    <header className="border-border/70 bg-background/95 relative z-20 border-b">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 md:px-8">
        <Link
          href="/"
          className="flex items-center gap-2"
          aria-label="RasoiGo home"
        >
          <span className="bg-primary text-on-primary grid size-10 place-items-center rounded-full text-sm font-bold">
            R
          </span>
          <span className="text-xl font-extrabold tracking-tight">
            rasoi<span className="text-accent">go</span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 lg:flex"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-muted-foreground hover:text-foreground text-sm font-semibold transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link
            href="/login"
            className="hover:bg-muted rounded-full px-4 py-2 text-sm font-semibold transition-colors"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="bg-primary text-on-primary hover:bg-foreground rounded-full px-5 py-3 text-sm font-bold transition-colors"
          >
            Find your cook
          </Link>
        </div>

        <button
          type="button"
          className="border-border grid size-11 place-items-center rounded-full border lg:hidden"
          aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          onClick={() => setIsOpen((open) => !open)}
        >
          {isOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      {isOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-border bg-background absolute inset-x-0 top-full flex flex-col gap-1 border-b px-5 pt-2 pb-5 shadow-lg lg:hidden"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsOpen(false)}
              className="hover:bg-muted rounded-xl px-3 py-3 font-semibold"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/login"
            onClick={() => setIsOpen(false)}
            className="hover:bg-muted rounded-xl px-3 py-3 font-semibold"
          >
            Log in
          </Link>
          <Link
            href="/register"
            onClick={() => setIsOpen(false)}
            className="bg-primary text-on-primary mt-2 rounded-full px-5 py-3 text-center font-bold"
          >
            Find your cook
          </Link>
        </nav>
      )}
    </header>
  );
}

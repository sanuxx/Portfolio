"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

const pages = [
  { href: "/", label: "About" },
  { href: "/work", label: "Work" },
  { href: "/life", label: "Life" },
  { href: "/books", label: "Books" },
  { href: "/learn", label: "Learn" },
  { href: "/research", label: "Research and Innovation" },
  { href: "/must-read", label: "Must Read" },
];

export function Header({ name }: { name: string }) {
  const path = usePathname().replace(/(.)\/$/, "$1"); // On GitHub Pages, addresses end in "/"
  const menu = useRef<HTMLDetailsElement>(null);
  const here = (href: string) => path === href || (href !== "/" && path.startsWith(`${href}/`));
  useEffect(() => {
    const close = (e: Event) => {
      const el = menu.current!;
      if (!el.open) return;
      if (e instanceof KeyboardEvent) {
        if (e.key !== "Escape") return;
        el.querySelector("summary")!.focus();
      } else if (el.contains(e.target as Node)) return;
      el.open = false;
    };
    document.addEventListener("keydown", close);
    document.addEventListener("pointerdown", close);
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", close);
    };
  }, []);
  const links = pages.map((p) => (
    <Link key={p.href} href={p.href} aria-current={here(p.href) ? "page" : undefined} onClick={() => menu.current?.removeAttribute("open")}>{p.label}</Link>
  ));
  return (
    <header className="header">
      <Link href="/" className="header-name">{name}</Link>
      <nav className="nav-bar" aria-label="Main">{links}</nav>
      <div className="header-end">
        <Link className="button button-solid header-contact" href={path === "/research" || path === "/must-read" ? `${path}#contact` : "/#contact"}>Let&rsquo;s talk <span aria-hidden="true">↗</span></Link>
        <details ref={menu} className="nav-menu">
          <summary>Menu</summary>
          <nav aria-label="Main">{links}</nav>
        </details>
      </div>
    </header>
  );
}

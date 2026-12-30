"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ChevronDown, Instagram, Linkedin, Menu, X } from "lucide-react";

interface NavLink {
  href: string;
  label: string;
  description?: string;
}
type NavItem = NavLink | { label: string; children: NavLink[] };

const NAV: NavItem[] = [
  { href: "/about", label: "About" },
  { href: "/programmes", label: "Programmes" },
  {
    label: "Get Involved",
    children: [
      { href: "/partnerships", label: "Partnerships", description: "Fund or co-deliver a programme." },
      { href: "/funding", label: "Funding & Services", description: "Commercial services that sustain our programmes." },
      { href: "/work-with-us", label: "Work With Us", description: "Join the trainer pool or volunteer." },
    ],
  },
  {
    label: "Stories",
    children: [
      { href: "/blog", label: "Blog", description: "News and updates from our community." },
      { href: "/gallery", label: "Gallery", description: "Photos from our programmes across Nigeria." },
    ],
  },
  { href: "/contact", label: "Contact" },
];

const SOCIAL = [
  { href: "https://www.instagram.com/tekforallorg", label: "Instagram", icon: Instagram },
  { href: "https://www.linkedin.com/company/tekforall", label: "LinkedIn", icon: Linkedin },
];

const underline = "relative after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[1.5px] after:rounded-full after:bg-current";

export function Navbar() {
  const pathname = usePathname() ?? "/";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [lastPath, setLastPath] = useState(pathname);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);

  if (pathname !== lastPath) {
    setLastPath(pathname);
    setMenu(null);
    setMobileOpen(false);
  }

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const solid = scrolled || mobileOpen;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!menu) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-nav-menu]")) setMenu(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      headerRef.current?.querySelector<HTMLButtonElement>(`[aria-controls="nav-${menu}"]`)?.focus();
      setMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menu]);

  const closeMobile = useCallback(() => {
    setMobileOpen(false);
    burgerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const header = headerRef.current;
    document.body.style.overflow = "hidden";
    const desktop = window.matchMedia("(min-width: 1024px)");
    const onDesktop = () => desktop.matches && setMobileOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") return closeMobile();
      if (e.key !== "Tab" || !header) return;
      const items = [...header.querySelectorAll<HTMLElement>("a[href], button")].filter((el) => el.offsetParent !== null);
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    desktop.addEventListener("change", onDesktop);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      desktop.removeEventListener("change", onDesktop);
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen, closeMobile]);

  const hover = (label: string | null, delay: number) => (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setMenu(label), delay);
  };

  const linkTone = solid ? "text-dark-steel hover:text-matte-black" : "text-white/95 hover:text-white";
  const activeTone = solid ? "text-matte-black" : "text-white";

  return (
    <header
      ref={headerRef}
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color] duration-300 ${
        mobileOpen ? "border-pale-silver bg-white" : solid ? "border-pale-silver bg-white" : "border-transparent"
      }`}
    >
      <nav aria-label="Main" className="mx-auto flex h-[72px] max-w-7xl items-center justify-between px-6 lg:h-[88px]">
        <Link href="/" className="shrink-0" aria-label="Tek4All home">
          <Image
            src={solid ? "/images/tek4all-wordmark-dark.png" : "/images/tek4all-wordmark-white.png"}
            alt="Tek4All"
            width={157}
            height={39}
            className="h-[31px] w-auto lg:h-[34px] xl:h-[39px]"
            priority
          />
        </Link>

        <ul className="hidden items-center gap-6 text-[clamp(17px,1.64vw,21px)] font-semibold font-ui lg:flex xl:gap-8">
          {NAV.map((item) => {
            if ("href" in item) {
              const active = isActive(item.href);
              return (
                <li key={item.label}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={`inline-flex min-h-11 items-center transition-colors ${active ? activeTone : linkTone}`}
                  >
                    <span className={active ? underline : ""}>{item.label}</span>
                  </Link>
                </li>
              );
            }
            const id = item.label.replace(/\s/g, "-").toLowerCase();
            const open = menu === id;
            const active = item.children.some((c) => isActive(c.href));
            return (
              <li key={item.label} className="relative" data-nav-menu onPointerEnter={hover(id, 100)} onPointerLeave={hover(null, 160)}>
                <button
                  type="button"
                  aria-expanded={open}
                  aria-controls={`nav-${id}`}
                  onClick={() => {
                    clearTimeout(hoverTimer.current);
                    setMenu(open ? null : id);
                  }}
                  className={`inline-flex min-h-11 cursor-pointer items-center gap-1.5 transition-colors ${active || open ? activeTone : linkTone}`}
                >
                  <span className={active ? underline : ""}>{item.label}</span>
                  <ChevronDown size={20} strokeWidth={2.2} className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`} />
                </button>
                {open && (
                  <div id={`nav-${id}`} className="absolute left-1/2 top-full w-[380px] -translate-x-1/2 pt-2">
                    <ul className="pop-in rounded-2xl border-2 border-matte-black bg-white p-1.5 shadow-[4px_5px_0_#525252]">
                      {item.children.map((c) => (
                        <li key={c.href}>
                          <Link
                            href={c.href}
                            aria-current={isActive(c.href) ? "page" : undefined}
                            onClick={() => setMenu(null)}
                            className="block rounded-[10px] px-3.5 py-3 transition-colors hover:bg-pale-silver/60"
                          >
                            <span className={`text-[18px] text-matte-black ${isActive(c.href) ? underline : ""}`}>{c.label}</span>
                            <span className="mt-1 block text-[15px] font-normal leading-snug text-dark-steel font-body">{c.description}</span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center lg:flex">
          {SOCIAL.map((s) => (
            <a
              key={s.label}
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={s.label}
              className={`flex h-12 w-11 items-center justify-center transition-colors xl:w-12 ${linkTone}`}
            >
              <s.icon className="size-[22px] xl:size-[26px]" strokeWidth={2} />
            </a>
          ))}
          <Link href="/partnerships" className={`btn btn-sm ml-3 whitespace-nowrap lg:text-[16px] xl:min-h-[52px] xl:px-6 xl:text-[18px] ${solid ? "btn-primary" : "btn-inverse"}`}>
            Partner With Us
          </Link>
        </div>

        <button
          ref={burgerRef}
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
          className={`-mr-2.5 flex h-12 w-12 items-center justify-center lg:hidden ${solid ? "text-matte-black" : "text-white"}`}
        >
          {mobileOpen ? <X size={32} /> : <Menu size={32} />}
        </button>
      </nav>

      {mobileOpen && (
        <div id="mobile-menu" className="soft-in h-[calc(100dvh-73px)] overflow-y-auto overscroll-contain bg-white px-6 pb-10 pt-2 lg:hidden">
          <ul>
            {NAV.map((item) =>
              "href" in item ? (
                <li key={item.label} className="border-b border-pale-silver">
                  <Link
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className="flex min-h-14 items-center text-xl font-semibold tracking-tight text-graphite font-heading"
                  >
                    {item.label}
                  </Link>
                </li>
              ) : (
                <li key={item.label} className="border-b border-pale-silver py-4">
                  <p className="mb-1 text-[13px] font-medium text-dark-steel font-ui">{item.label}</p>
                  <ul>
                    {item.children.map((c) => (
                      <li key={c.href}>
                        <Link
                          href={c.href}
                          onClick={() => setMobileOpen(false)}
                          aria-current={isActive(c.href) ? "page" : undefined}
                          className="block py-2.5"
                        >
                          <span className="block text-[17px] font-medium text-graphite">{c.label}</span>
                          <span className="block text-[13px] text-dark-steel">{c.description}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </li>
              ),
            )}
          </ul>
          <div className="mt-7 flex gap-3">
            {SOCIAL.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={s.label}
                className="flex h-11 w-11 items-center justify-center rounded-full border border-pale-silver text-graphite"
              >
                <s.icon size={19} strokeWidth={1.8} />
              </a>
            ))}
          </div>
          <Link href="/partnerships" onClick={() => setMobileOpen(false)} className="btn btn-lg btn-primary mt-6 w-full">
            Partner With Us
          </Link>
        </div>
      )}
    </header>
  );
}

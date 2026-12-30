"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Instagram, Linkedin, Mail, Phone, MapPin, ArrowRight } from "lucide-react";
import { FormStatus } from "@/components/ui/FormStatus";
import { createClient } from "@/lib/supabase/client";

const QUICK_LINKS = [
  { href: "/about", label: "About" },
  { href: "/programmes", label: "Programmes" },
  { href: "/partnerships", label: "Partnerships" },
  { href: "/work-with-us", label: "Work With Us" },
  { href: "/gallery", label: "Gallery" },
  { href: "/blog", label: "Blog" },
  { href: "/contact", label: "Contact" },
];

const PROGRAMME_LINKS = [
  { href: "/programmes/ai4all-school-tours", label: "AI4All School Tours" },
  { href: "/programmes/women-in-tek", label: "Women-in-Tek" },
  { href: "/programmes/tek4teachers", label: "Tek4Teachers" },
  { href: "/programmes/nextgen-innovators", label: "NextGen Innovators" },
  { href: "/funding", label: "Funding & Services" },
  { href: "https://sabitek.app", label: "Sabitek" },
];

/** Loose pixels thinning out from the card's top corner. */
const PIXELS = "0,0 1,0 2,0 3,0 4,0 5,0 7,0 9,0 0,1 1,1 2,1 4,1 6,1 0,2 1,2 3,2 5,2 0,3 2,3 0,4 1,4 0,6".split(" ").map((p) => p.split(",").map(Number));
function PixelDrift() {
  return (
    <svg className="absolute right-[14px] top-[14px] h-[84px] w-[120px] text-pale-silver md:h-[126px] md:w-[180px]" viewBox="0 0 10 7" shapeRendering="crispEdges" aria-hidden="true">
      {PIXELS.map(([x, y]) => <rect key={`${x},${y}`} x={9 - x} y={y} width="1" height="1" fill="currentColor" opacity={1 - (x + y) * 0.075} />)}
    </svg>
  );
}

export function Footer() {
  // These pages close with their own call to action
  const showCta = !["/about", "/funding"].includes(usePathname() ?? "");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;

    setStatus("loading");
    try {
      const supabase = createClient();
      const { error } = await supabase.from("form_submissions").insert({
        form_type: "newsletter",
        data: { email: email.trim() },
      });
      if (error) throw error;
      setStatus("success");
      setEmail("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <>
      {/* ===== JOIN THE MOVEMENT: a card across the line where the page ends and the footer begins ===== */}
      {showCta && (
        <section className="bg-[linear-gradient(var(--color-soft-white)_52%,var(--color-matte-black)_52%)] px-4 pt-4 md:px-6 md:pt-8" aria-label="Join the Movement">
          <div className="pixel-card mx-auto max-w-[1080px] px-6 py-10 [--dx:7px] [--dy:8px] [--px:6px] md:px-14 md:py-14">
            <PixelDrift />
            <div className="relative flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between lg:gap-14">
              <div>
                <h2 className="mb-4 text-[2.4rem] leading-[1.05] text-graphite md:text-[3.4rem]">Join the Movement</h2>
                <p className="max-w-lg text-base leading-relaxed text-dark-steel md:text-lg">
                  Partner with us to bridge the digital divide and empower communities
                  with future-ready skills.
                </p>
              </div>
              <div className="flex shrink-0 flex-col gap-3 sm:flex-row">
                <Link href="/partnerships" className="btn btn-lg btn-primary">
                  Partner With Us
                  <ArrowRight size={16} className="btn-arrow" />
                </Link>
                <Link href="/work-with-us" className="btn btn-lg btn-secondary">
                  Work With Us
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}

    <footer className="bg-matte-black text-white [&_:focus-visible]:outline-white!">
      {/* ===== MAIN FOOTER ===== */}
      <div className="mx-auto max-w-7xl px-6 pb-12 pt-16 md:pt-20">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:gap-x-8 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="col-span-2 md:col-span-1 lg:col-span-4">
            <Image
              src="/images/tek4all-logo-white.png"
              alt="Tek4All"
              width={140}
              height={42}
              className="mb-5 h-9 w-auto"
            />
            <p className="mb-8 max-w-xs text-sm leading-relaxed text-white/70">
              Bridging the digital divide through practical skills, inclusive
              access, and future-ready systems.
            </p>
            <div className="flex gap-3">
              <a
                href="https://www.instagram.com/tekforallorg"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/80 transition-colors duration-300 hover:border-white/50 hover:bg-white/5 hover:text-white"
              >
                <Instagram size={16} strokeWidth={1.8} />
              </a>
              <a
                href="https://www.linkedin.com/company/tekforall"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 text-white/80 transition-colors duration-300 hover:border-white/50 hover:bg-white/5 hover:text-white"
              >
                <Linkedin size={16} strokeWidth={1.8} />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="mb-5 text-base text-white">
              Quick Links
            </h3>
            <ul>
              {QUICK_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-sm text-white/70 transition-colors duration-200 hover:text-white md:min-h-9"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Programmes */}
          <div className="lg:col-span-3">
            <h3 className="mb-5 text-base text-white">
              Programmes
            </h3>
            <ul>
              {PROGRAMME_LINKS.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-sm text-white/70 transition-colors duration-200 hover:text-white md:min-h-9"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact + Newsletter */}
          <div className="col-span-2 md:col-span-1 lg:col-span-3">
            <h3 className="mb-5 text-base text-white">
              Contact
            </h3>
            <ul className="mb-10">
              <li className="flex items-center gap-2.5 text-sm text-white/70">
                <Mail size={15} strokeWidth={1.8} className="shrink-0 text-white/60" />
                <a href="mailto:impact@tekforall.org" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-white md:min-h-9">
                  impact@tekforall.org
                </a>
              </li>
              <li className="flex items-center gap-2.5 text-sm text-white/70">
                <Phone size={15} strokeWidth={1.8} className="shrink-0 text-white/60" />
                <a href="tel:+2347031064144" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-white md:min-h-9">
                  +234-703-106-4144
                </a>
              </li>
              <li className="flex items-start gap-2.5 pt-1.5 text-sm leading-relaxed text-white/70">
                <MapPin size={15} strokeWidth={1.8} className="mt-1 shrink-0 text-white/60" />
                <span>
                  <span className="block text-white">Head Office</span>
                  Ventures Park, 5 Kwaji Close, Maitama, Abuja, Nigeria
                </span>
              </li>
              <li className="flex items-start gap-2.5 pt-3 text-sm leading-relaxed text-white/70">
                <MapPin size={15} strokeWidth={1.8} className="mt-1 shrink-0 text-white/60" />
                <span>
                  <span className="block text-white">Training Center</span>
                  No. 10 Regent Park, Minfa One Estate, Lokogoma, Abuja, Nigeria
                </span>
              </li>
            </ul>

            {/* Newsletter */}
            <h3 className="mb-4 text-base text-white">
              Join Our Community
            </h3>
            <form onSubmit={handleNewsletter} className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] p-1.5 transition-colors duration-300 focus-within:border-white">
              <label htmlFor="footer-newsletter-email" className="sr-only">
                Email address
              </label>
              <input
                id="footer-newsletter-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email"
                required
                className="min-w-0 flex-1 bg-transparent px-3.5 text-sm text-white placeholder:text-white/60 focus-visible:outline-none!"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-matte-black transition-colors duration-300 hover:bg-soft-white disabled:opacity-50"
                aria-label="Subscribe"
              >
                <ArrowRight size={16} />
              </button>
            </form>
            <FormStatus status={status} success="Welcome to our community!" className="mt-3 text-white/80" />
          </div>
        </div>

        {/* Bottom bar. The extra space keeps the links clear of the fixed assistant button. */}
        <div className="mt-16 flex flex-col items-center justify-between gap-4 border-t border-white/10 pb-16 pt-8 md:flex-row md:pb-0 md:pr-24 lg:pr-32">
          <p className="text-sm text-white/60">
            Tek4All &copy; {new Date().getFullYear()}. All rights reserved.
          </p>
          <div className="flex flex-wrap justify-center gap-x-7 text-sm text-white/60">
            <Link href="/privacy" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-white">
              Privacy Policy
            </Link>
            <Link href="/terms" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-white">
              Terms
            </Link>
            <Link href="/safeguarding" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-white">
              Safeguarding
            </Link>
            <Link href="/code-of-conduct" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-white">
              Code of Conduct
            </Link>
          </div>
        </div>
      </div>
    </footer>
    </>
  );
}

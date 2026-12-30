import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Check, Gift, Handshake, Heart } from "lucide-react";
import { PartnershipForm } from "@/components/forms/PartnershipForm";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Partnerships",
  description:
    "Together we can bridge the digital divide, empower communities, and build an inclusive digital economy. Your partnership creates lasting impact.",
};

const REASONS = [
  "Direct community reach across underserved populations in Nigeria",
  "Transparent reporting and measurable impact metrics",
  "Structured programmes with proven delivery track record",
  "Alignment with SDGs and CSR frameworks",
  "Flexible partnership models tailored to your goals",
  "Dedicated partnership management and regular updates",
];

export default function PartnershipsPage() {
  return (
    <>
      <PageHero
        eyebrow="Partnerships"
        title="Partner With Us"
        description="Together we can bridge the digital divide, empower communities, and build an inclusive digital economy. Your partnership creates lasting impact."
        image="/images/heroes/partnerships.webp"
      />

      {/* Ways to partner: one lead card, two supporting */}
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <FadeIn>
            <SectionHeading title="Ways to Partner" />
          </FadeIn>
          <div className="grid gap-6 lg:grid-cols-2">
            <FadeIn className="lg:row-span-2">
              <div className="card flex h-full flex-col bg-linear-to-br from-white to-pale-silver/60 md:p-12">
                <span className="icon-tile">
                  <Handshake size={21} strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h3 className="mt-10 text-3xl text-graphite md:text-[2.6rem] lg:mt-auto lg:pt-16">Corporate Partnerships</h3>
                <p className="mt-5 max-w-xl text-lg leading-relaxed text-dark-steel">
                  Collaborate on tech education, digital literacy, infrastructure, and mentorship programmes aligned with your CSR goals. We bring community reach, programme expertise, and measurable outcomes.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={0.08}>
              <div className="card h-full">
                <h3 className="flex items-center gap-3 text-xl text-graphite">
                  <Gift size={20} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                  Donations & In-Kind Support
                </h3>
                <p className="mt-4 leading-relaxed text-dark-steel">
                  Cash or in-kind contributions (laptops, tablets, internet devices, learning materials) from individuals, corporates, and institutions. Every contribution directly reaches communities.
                </p>
              </div>
            </FadeIn>
            <FadeIn delay={0.16}>
              <Link href="/work-with-us" className="card card-link group block h-full">
                <h3 className="flex items-center gap-3 text-xl text-graphite">
                  <Heart size={20} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                  Volunteer Your Skills
                  <ArrowRight
                    size={18}
                    strokeWidth={1.8}
                    className="ml-auto shrink-0 text-dark-steel transition-transform duration-300 group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </h3>
                <p className="mt-4 leading-relaxed text-dark-steel">
                  Remote and flexible volunteer opportunities for educators, tech experts, writers, marketers, and community leaders. Share your expertise from anywhere in the world.
                </p>
              </Link>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* Why partner, with the enquiry form alongside */}
      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-2 lg:gap-20">
          <FadeIn>
            <h2 className="text-3xl text-graphite md:text-[2.6rem]">Why Partner with Tek4All?</h2>
            <ul className="mt-8 border-b border-pale-silver">
              {REASONS.map((reason) => (
                <li key={reason} className="flex items-start gap-3 border-t border-pale-silver py-4 leading-relaxed text-graphite">
                  <Check size={17} strokeWidth={1.8} className="mt-1 shrink-0 text-dark-steel" aria-hidden="true" />
                  {reason}
                </li>
              ))}
            </ul>
            <div className="relative mt-10 hidden aspect-[3/2] overflow-hidden rounded-[22px] lg:block">
              <Image
                src="/images/art/partnership-join.webp"
                alt=""
                fill
                sizes="(min-width: 1024px) 576px, 1px"
                className="object-cover"
              />
            </div>
          </FadeIn>
          <div className="card rounded-[28px] md:p-10 lg:sticky lg:top-28 lg:self-start">
            <h2 className="mb-8 text-2xl text-graphite">Programme Partnership</h2>
            <PartnershipForm />
          </div>
        </div>
      </section>
    </>
  );
}

import type { ReactNode } from "react";
import { ContactForm } from "@/components/forms/ContactForm";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Be part of the movement to bridge the digital divide. Contact us to volunteer, partner, or support Tek4All.",
};

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="border-t border-pale-silver py-6">
      <dt className="text-sm text-dark-steel font-ui">{term}</dt>
      <dd className="mt-1 text-lg leading-relaxed text-graphite">{children}</dd>
    </div>
  );
}

const DETAIL_LINK =
  "inline-flex min-h-11 items-center font-heading text-2xl font-semibold tracking-tight underline decoration-transparent decoration-1 underline-offset-4 transition-colors duration-300 hover:decoration-steel";

export default function ContactPage() {
  return (
    <>
      <PageHero
        eyebrow="Contact"
        title="Get in Touch"
        description="Be part of the movement to bridge the digital divide. Contact us to volunteer, partner, or support Tek4All."
        image="/images/heroes/contact.webp"
      />

      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-14 px-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:gap-20">
          <div className="card rounded-[28px] md:p-12">
            <h2 className="mb-8 text-2xl text-graphite md:text-3xl">Send Us a Message</h2>
            <ContactForm />
          </div>

          <FadeIn>
            <h2 className="mb-8 text-2xl text-graphite md:text-3xl">Contact Details</h2>
            <dl className="border-b border-pale-silver">
              <Detail term="Email">
                <a href="mailto:impact@tekforall.org" className={DETAIL_LINK}>
                  impact@tekforall.org
                </a>
              </Detail>
              <Detail term="Phone">
                <a href="tel:+2347031064144" className={DETAIL_LINK}>
                  +234-703-106-4144
                </a>
              </Detail>
              <Detail term="Head Office">
                Ventures Park, 5 Kwaji Close,
                <br />
                Maitama, Abuja 904101, FCT, Nigeria
              </Detail>
              <Detail term="Training Center">
                No. 10 Regent Park, Minfa One Estate,
                <br />
                Lokogoma, Abuja, Nigeria
              </Detail>
              <Detail term="Hours">Monday – Friday, 9:00 AM – 5:00 PM (WAT)</Detail>
            </dl>
          </FadeIn>
        </div>
      </section>
    </>
  );
}

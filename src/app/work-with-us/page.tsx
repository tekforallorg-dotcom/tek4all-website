import Link from "next/link";
import type { Metadata } from "next";
import { ArrowDown } from "lucide-react";
import { ApplyPanels } from "@/components/forms/ApplyPanels";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";

export const metadata: Metadata = {
  title: "Work With Us",
  description: "Join the Tek4All trainer pool or volunteer. Your skills can help empower communities across Nigeria.",
};

const ROLES = [
  "Tech Training Facilitator", "Content Writer / Storyteller", "Social Media & Marketing", "Graphic Designer",
  "Research & Data Analyst", "Community Outreach", "Programme Coordination", "Mentorship",
];

const RECEIVE = [
  "A signed volunteer certificate and recommendation letter",
  "Access to Tek4All's volunteer community and resources",
  "Mentorship and professional development opportunities",
  "The satisfaction of making a real impact",
];

const POOL_STEPS = [
  { title: "Apply", body: "Tell us what you teach, when you are free and how much notice you need. Attach your CV." },
  { title: "Review", body: "AI reads every application first. It can welcome you in, but only a person can turn you down." },
  { title: "Join", body: "Once accepted, you get a welcome email and your profile joins the pool." },
  { title: "Teach", body: "When a school, community or organisation needs your skills, we check your availability first." },
];

export default function WorkWithUsPage() {
  return (
    <>
      <PageHero
        eyebrow="Get Involved"
        title="Work With Us"
        description="Make an impact from anywhere. Your skills can help empower communities across Nigeria."
        image="/images/heroes/work.webp"
      >
        <div className="mt-9 flex flex-col gap-3 sm:flex-row">
          <a href="#trainer-pool" className="btn btn-lg btn-inverse">Join the trainer pool <ArrowDown size={16} /></a>
          <a href="#volunteer" className="btn btn-lg btn-outline-inverse">Volunteer</a>
        </div>
      </PageHero>

      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <FadeIn>
            <h2 className="max-w-3xl text-3xl font-bold tracking-tight text-graphite md:text-[2.6rem]">How the trainer pool works</h2>
          </FadeIn>
          <ol className="mt-12 grid gap-x-10 gap-y-10 border-t border-graphite sm:grid-cols-2 lg:grid-cols-4">
            {POOL_STEPS.map((s, i) => (
              <li key={s.title} className="border-pale-silver pt-6 max-sm:border-b max-sm:pb-8">
                <FadeIn delay={i * 0.08}>
                  <h3 className="flex items-baseline justify-between text-2xl font-semibold text-graphite">
                    {s.title} <span className="text-sm font-medium tabular-nums tracking-normal text-dark-steel font-ui">{i + 1}</span>
                  </h3>
                  <p className="mt-3 leading-relaxed text-dark-steel">{s.body}</p>
                </FadeIn>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-gradient-to-b from-soft-white to-white pb-20 pt-20 md:pb-28 md:pt-28">
        <div className="mx-auto grid max-w-7xl gap-x-16 gap-y-14 px-6 lg:grid-cols-12">
          <FadeIn className="lg:col-span-5">
            <h2 className="text-3xl font-bold tracking-tight text-graphite md:text-[2.6rem]">Why Volunteer?</h2>
            <p className="mt-5 text-lg leading-relaxed text-dark-steel">
              Whether you are a tech expert, educator, writer, marketer, or community leader, there is a place for you at
              Tek4All. All volunteer roles are remote and flexible, allowing you to contribute from anywhere.
            </p>
            <h3 className="mt-10 text-lg font-semibold text-graphite">Volunteer Roles</h3>
            <p className="mt-3 leading-relaxed text-dark-steel">{ROLES.join(" · ")}</p>
          </FadeIn>
          <FadeIn delay={0.08} className="lg:col-span-7">
            <h3 className="text-lg font-semibold text-graphite">What You&apos;ll Receive</h3>
            <ul className="mt-5 border-t border-graphite">
              {RECEIVE.map((item) => (
                <li key={item} className="border-b border-pale-silver py-6 text-xl font-medium leading-snug tracking-tight text-graphite font-heading md:text-2xl">
                  {item}
                </li>
              ))}
            </ul>
          </FadeIn>
        </div>
      </section>

      <section className="bg-soft-white py-20 md:py-28" aria-label="Apply">
        <div className="mx-auto max-w-[960px] px-4 md:px-6">
          <ApplyPanels />
          <div className="mt-10 px-2 text-sm leading-relaxed text-dark-steel md:px-10">
            <p>
              <strong className="font-semibold text-graphite">Safeguarding Note.</strong> Tek4All is committed to safeguarding
              children and vulnerable adults. All volunteers and trainers agree to our{" "}
              <Link href="/safeguarding" className="font-medium text-graphite underline underline-offset-[3px]">Safeguarding Policy</Link> and{" "}
              <Link href="/code-of-conduct" className="font-medium text-graphite underline underline-offset-[3px]">Code of Conduct</Link>.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}

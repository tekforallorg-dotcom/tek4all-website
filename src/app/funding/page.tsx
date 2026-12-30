import Link from "next/link";
import { ArrowRight, GraduationCap, Globe, Brain, Code, Layers, Check } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { publishedStats } from "@/lib/publishedStats";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Funding & Sustainability",
  description: "How Tek4All sustains its digital inclusion programmes through technical expertise and B2B services.",
};

const SERVICES = [
  {
    icon: Brain,
    title: "Corporate Training",
    description: "Practical AI, data literacy, and digital transformation training for teams across NGOs, corporates, public sector, and foundations.",
    capabilities: ["AI and automation workshops", "Data literacy bootcamps", "Digital transformation strategy", "Change management enablement"],
  },
  {
    icon: GraduationCap,
    title: "Learning Management Systems",
    description: "Custom LMS development for schools, training institutions, and government agencies. We build learning platforms that scale.",
    capabilities: ["Cohort and programme management", "Progress tracking and analytics", "Certificate generation", "Institutional dashboard design"],
  },
  {
    icon: Layers,
    title: "Sabitek for Institutions",
    description: "Our B2B learning platform for schools, NGOs, and training providers. AI-powered tools, smart quizzes, and QR-verifiable certificates, ready to deploy.",
    capabilities: ["Private institution workspace", "SabiBot multilingual AI assistant", "SabiQuiz auto-generated assessments", "Cohort invite and tracking tools"],
    cta: { label: "Explore Sabitek", href: "https://sabitek.app" },
  },
  {
    icon: Globe,
    title: "Internet Solutions for Enterprise and SMEs",
    description: "Connectivity infrastructure, network implementation, and enterprise internet solutions that keep organisations running.",
    capabilities: ["Network design and deployment", "ISP integration and optimisation", "Wi-Fi infrastructure for campuses", "Managed connectivity services"],
  },
  {
    icon: Code,
    title: "Mobile and Web Development",
    description: "End-to-end product development: mobile apps, web platforms, dashboards, and digital tools built for African contexts.",
    capabilities: ["React, Next.js, React Native", "Supabase and cloud infrastructure", "API design and integration", "UI/UX design and prototyping"],
  },
];

const STATS = [
  { number: "100%", label: "Revenue funds impact" },
  { number: "5", label: "Service lines" },
  { from: "Community Members", label: "Community members reached" },
  { from: "People Trained", label: "People trained" },
];

export default async function FundingPage() {
  const stats = await publishedStats();
  return (
    <>
      <PageHero
        eyebrow="Sustainability"
        title="How We Fund Our Mission"
        description="Technical expertise that powers digital inclusion. Every service contract directly funds our programmes."
        image="/images/heroes/funding.webp"
      />

      {/* The model */}
      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 lg:grid-cols-2 lg:gap-20">
          <FadeIn>
            <h2 className="text-3xl text-graphite md:text-[2.6rem]">Impact Through Expertise</h2>
            <p className="mt-6 text-lg leading-relaxed text-dark-steel">
              Tek4All runs school tours, community training, youth clubs, and teacher programmes at no cost to beneficiaries. We fund this by offering our technical skills as commercial services.
            </p>
            <p className="mt-4 text-lg leading-relaxed text-dark-steel">
              Every corporate training delivered, every LMS built, every product shipped. The revenue goes directly into funding the next cohort. When you work with us, you invest in a quality technical partner and a mission that matters.
            </p>
          </FadeIn>
          <FadeIn delay={0.1}>
            {/* The 1px gap over a silver ground draws the inner hairlines */}
            <ul className="card grid grid-cols-2 gap-px overflow-hidden bg-pale-silver p-0">
              {STATS.map((stat) => (
                <li key={stat.label} className="bg-linear-to-br from-white to-soft-white px-5 py-9 md:px-8 md:py-12">
                  <p className="font-heading text-4xl font-semibold tabular-nums tracking-tight text-graphite md:text-[3.25rem] md:leading-none">
                    {stat.from ? stats[stat.from] : stat.number}
                  </p>
                  <p className="mt-3 text-sm leading-snug text-dark-steel md:text-base">{stat.label}</p>
                </li>
              ))}
            </ul>
          </FadeIn>
        </div>
      </section>

      {/* Services */}
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <FadeIn>
            <SectionHeading
              title="What We Build"
              lede="Five service lines that turn our technical expertise into sustainable impact."
            />
          </FadeIn>
          <ul className="border-b border-pale-silver">
            {SERVICES.map((svc) => (
              <li key={svc.title} className="border-t border-pale-silver py-10 md:py-14">
                <FadeIn className="grid gap-6 lg:grid-cols-12 lg:gap-12">
                  <div className="flex items-start gap-5 lg:col-span-5">
                    <span className="icon-tile">
                      <svc.icon size={21} strokeWidth={1.8} aria-hidden="true" />
                    </span>
                    <h3 className="pt-2 text-2xl text-graphite md:text-[1.75rem]">{svc.title}</h3>
                  </div>
                  <div className="lg:col-span-7">
                    <p className="text-lg leading-relaxed text-dark-steel">{svc.description}</p>
                    <ul className="mt-6 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                      {svc.capabilities.map((cap) => (
                        <li key={cap} className="flex items-start gap-2.5 text-graphite">
                          <Check size={16} strokeWidth={1.8} className="mt-1 shrink-0 text-dark-steel" aria-hidden="true" />
                          {cap}
                        </li>
                      ))}
                    </ul>
                    {svc.cta && (
                      <a href={svc.cta.href} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-secondary mt-8">
                        {svc.cta.label} <ArrowRight size={14} className="btn-arrow" />
                      </a>
                    )}
                  </div>
                </FadeIn>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Closer. Footer.tsx leaves out its own call to action on this route. */}
      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <FadeIn>
            <div className="card flex flex-col gap-10 rounded-[28px] bg-linear-to-br from-white to-pale-silver/50 md:p-14 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h2 className="text-3xl text-graphite md:text-[2.6rem]">Work With Us</h2>
                <p className="mt-4 text-lg leading-relaxed text-dark-steel">
                  Need a technical partner for your next project? Every engagement funds our digital inclusion programmes across Nigeria.
                </p>
              </div>
              <Link href="/contact" className="btn btn-lg btn-primary">
                Get in Touch <ArrowRight size={16} className="btn-arrow" />
              </Link>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}

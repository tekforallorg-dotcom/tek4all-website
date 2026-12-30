import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Globe, Equal, Leaf, Eye, BookOpen, Zap, Heart, GraduationCap, School, Users, Building2 } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { publishedStats } from "@/lib/publishedStats";
import type { TeamMember } from "@/lib/types";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "About",
  description:
    "Learn about Tek4All's mission to bridge the digital divide in Nigeria through inclusive digital skills, AI literacy, and community empowerment.",
};

const VALUES = [
  { icon: Globe, title: "Inclusivity", description: "Working towards creating a level playing field for all." },
  { icon: Equal, title: "Equality", description: "Fostering equal access to technology education." },
  { icon: Leaf, title: "Sustainability", description: "Focusing on scalability and replicability for wider impact." },
  { icon: Eye, title: "Transparency", description: "Building trust with stakeholders and communities." },
  { icon: BookOpen, title: "Continuous Learning", description: "Building capacity for long-term self-sufficiency." },
  { icon: Zap, title: "Social Impact", description: "Unlocking technological, educational, and economic opportunities." },
];

const AUDIENCES = [
  { icon: Heart, title: "Women & Girls", description: "Bridging the gender gap in tech through digital skills and mentorship.", from: "Women Trained" },
  { icon: Users, title: "Children & Youth", description: "STEM education, digital skills, and mentorship for future tech leaders.", from: "Children & Youth Reached" },
  { icon: GraduationCap, title: "Teachers", description: "AI workflows and data skills to transform classroom delivery.", from: "Teachers Trained" },
  { icon: School, title: "Secondary Schools", description: "Integrating STEM into curricula with resources and training.", from: "Schools Reached" },
  { icon: Building2, title: "Low-income Communities", description: "Tech hubs, mentorship, career pathways, and connectivity.", from: "Community Members" },
  { icon: Users, title: "NGOs & Programme Teams", description: "Tools, training, and systems for operational excellence.", stat: "" },
];

export default async function AboutPage() {
  const supabase = await createServerSupabaseClient();
  const [{ data: team }, stats] = await Promise.all([
    supabase.from("team_members").select("*").eq("is_visible", true).order("sort_order"),
    publishedStats(),
  ]);

  const teamMembers = (team ?? []) as TeamMember[];

  return (
    <>
      <PageHero
        eyebrow="About Tek4All"
        title="Bridging the Digital Divide, One Community at a Time"
        description="We equip underserved communities with future-ready digital skills, empowering individuals and organisations to thrive in the digital economy."
        image="/images/heroes/about.webp"
      />

      {/* Mission, vision and the programme photograph read as one block */}
      <section className="bg-white py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-6 px-6 lg:grid-cols-12">
          <FadeIn className="lg:col-span-7">
            <div className="card flex h-full flex-col bg-linear-to-br from-white to-pale-silver/60 md:p-12">
              <h2 className="text-lg text-dark-steel">Our Mission</h2>
              <p className="mt-5 font-heading text-3xl font-semibold leading-[1.12] tracking-tight text-graphite md:text-[2.6rem]">
                Equipping underserved communities with future-ready digital skills.
              </p>
              <p className="mt-10 max-w-xl leading-relaxed text-dark-steel lg:mt-auto lg:pt-14">
                A dedication to fair and equitable access to technology, empowering
                all Nigerians to thrive through inclusive opportunities, digital
                education, and connectivity, unlocking the potential of
                marginalised populations and fostering inclusive socio-economic
                development.
              </p>
            </div>
          </FadeIn>
          <FadeIn delay={0.1} className="lg:col-span-5">
            <div className="gradient-dark flex h-full flex-col rounded-[22px] p-6 md:p-12">
              <h2 className="text-lg text-white/70">Our Vision</h2>
              <p className="mt-5 font-heading text-2xl font-semibold leading-[1.15] tracking-tight text-white md:text-[2rem]">
                An inclusive digital economy where everyone can thrive.
              </p>
              <p className="mt-10 leading-relaxed text-white/70 lg:mt-auto lg:pt-14">
                To build a digitally empowered Nigeria, one community at a time,
                where every individual has equitable access to the tools, skills,
                and opportunities needed to realise their potential, secure
                meaningful livelihoods, and drive inclusive growth.
              </p>
            </div>
          </FadeIn>
          <FadeIn className="lg:col-span-12">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-light-gray md:aspect-[21/9]">
              <Image
                src="https://assets.zyrosite.com/cdn-cgi/image/format=auto,w=1920,fit=crop/dWxBMoMroJirPV5w/d2153507-8151-4d70-9f30-306d831d9f67-m6LjXoZZ5xS54W87.jpg"
                alt="Tek4All community training session"
                fill
                sizes="(max-width: 1280px) 100vw, 1232px"
                className="object-cover"
              />
            </div>
          </FadeIn>
        </div>
      </section>

      {/* Values */}
      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto grid max-w-7xl px-6 lg:grid-cols-12 lg:gap-12">
          <FadeIn className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <SectionHeading title="Our Values" />
          </FadeIn>
          <FadeIn className="lg:col-span-8">
            <ul className="grid gap-x-12 sm:grid-cols-2">
              {VALUES.map((v) => (
                <li key={v.title} className="border-t border-pale-silver pb-10 pt-7">
                  <h3 className="flex items-center gap-3 text-xl text-graphite">
                    <v.icon size={19} strokeWidth={1.8} className="shrink-0" aria-hidden="true" />
                    {v.title}
                  </h3>
                  <p className="mt-3 leading-relaxed text-dark-steel">{v.description}</p>
                </li>
              ))}
            </ul>
          </FadeIn>
        </div>
      </section>

      {/* Who We Serve */}
      <section className="gradient-dark py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <FadeIn>
            <SectionHeading
              tone="dark"
              title="Who We Serve"
              lede="Focusing on the critical leverage points in the ecosystem to drive sustainable inclusion."
            />
          </FadeIn>
          <FadeIn>
            <ul className="border-b border-white/10">
              {AUDIENCES.map((a) => (
                <li
                  key={a.title}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-5 gap-y-4 border-t border-white/10 py-7 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1.4fr)_10rem] md:gap-x-8 md:py-8"
                >
                  <span className="icon-tile icon-tile-inverse">
                    <a.icon size={21} strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="text-xl text-white md:text-2xl">{a.title}</h3>
                  <p className="text-right font-heading text-3xl font-semibold tabular-nums tracking-tight text-white md:col-start-4 md:row-start-1 md:text-5xl">
                    {a.from ? stats[a.from] : a.stat}
                  </p>
                  <p className="col-span-full leading-relaxed text-white/70 md:col-span-1 md:col-start-3 md:row-start-1">
                    {a.description}
                  </p>
                </li>
              ))}
            </ul>
          </FadeIn>
        </div>
      </section>

      {/* Team */}
      {teamMembers.length > 0 && (
        <section className="bg-white py-20 md:py-28">
          <div className="mx-auto max-w-7xl px-6">
            <FadeIn>
              <SectionHeading title="Our Team" />
            </FadeIn>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4 lg:gap-y-14">
              {teamMembers.map((member, i) => (
                <li key={member.id}>
                  <FadeIn delay={(i % 4) * 0.06}>
                    <div className="relative aspect-[3/4] overflow-hidden rounded-[22px] bg-linear-to-b from-soft-white to-pale-silver">
                      {member.image_url && (
                        <Image
                          src={member.image_url}
                          alt={member.name}
                          fill
                          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 290px"
                          className="object-cover object-top"
                        />
                      )}
                    </div>
                    <h3 className="mt-5 text-lg text-graphite">{member.name}</h3>
                    <p className="mt-1 text-sm text-dark-steel">{member.role}</p>
                  </FadeIn>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {/* Closer */}
      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <FadeIn>
            <div className="card flex flex-col gap-10 rounded-[28px] bg-linear-to-br from-white to-pale-silver/50 md:p-14 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-xl">
                <h2 className="text-3xl text-graphite md:text-[2.6rem]">Ready to Make an Impact?</h2>
                <p className="mt-4 text-lg leading-relaxed text-dark-steel">
                  Partner with us, volunteer your skills, or support our programmes.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/partnerships" className="btn btn-lg btn-primary">
                  Partner With Us <ArrowRight size={16} className="btn-arrow" />
                </Link>
                <Link href="/work-with-us" className="btn btn-lg btn-secondary">
                  Volunteer
                </Link>
              </div>
            </div>
          </FadeIn>
        </div>
      </section>
    </>
  );
}

import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Programme } from "@/lib/types";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("programmes")
    .select("title, short_description")
    .eq("slug", slug)
    .single();

  if (!data) return { title: "Programme Not Found" };

  return {
    title: data.title,
    description: data.short_description ?? undefined,
  };
}

export default async function ProgrammeDetailPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("programmes")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .single();

  if (!data) notFound();

  const programme = data as Programme;

  const paragraphs = (programme.body ?? "").split("\n").filter((line) => line.trim());
  const facts = [
    { title: "Who It Serves", text: programme.who_it_serves },
    { title: "Outcomes", text: programme.outcomes },
  ].filter((fact) => fact.text);

  return (
    <>
      <PageHero
        title={programme.title}
        description={programme.short_description}
        back={{ href: "/programmes", label: "All Programmes" }}
      >
        <p className="mt-8 inline-flex rounded-full border border-white/20 px-4 py-2 text-sm text-white/80 font-ui">
          {programme.category}
        </p>
      </PageHero>

      <section className="bg-white py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-6">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-20">
            <FadeIn>
              {programme.cover_image_url && (
                <div className="relative mb-12 aspect-[16/10] overflow-hidden rounded-[22px] bg-light-gray">
                  <Image
                    src={programme.cover_image_url}
                    alt={programme.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 800px"
                    className="object-cover"
                  />
                </div>
              )}
              <div className="prose-t4a">
                {paragraphs.map((paragraph, i) => (
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            </FadeIn>

            <aside className="lg:sticky lg:top-28 lg:self-start">
              {facts.map((fact) => (
                <div key={fact.title} className="border-t border-pale-silver pb-8 pt-6">
                  <h2 className="text-lg text-graphite">{fact.title}</h2>
                  <p className="mt-2 leading-relaxed text-dark-steel">{fact.text}</p>
                </div>
              ))}
              <div className="gradient-dark rounded-[22px] p-7">
                <h2 className="text-xl text-white">Support This Programme</h2>
                <p className="mt-2 leading-relaxed text-white/70">Partner with us to scale this initiative.</p>
                <Link href="/partnerships" className="btn btn-sm btn-inverse mt-6">
                  Partner <ArrowRight size={14} className="btn-arrow" />
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}

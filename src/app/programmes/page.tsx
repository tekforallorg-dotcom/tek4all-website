import { PageHero } from "@/components/ui/PageHero";
import { ProgrammeExplorer, type ProgrammeCard } from "@/components/programmes/ProgrammeExplorer";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Programmes",
  description:
    "Explore Tek4All's programmes: AI education, digital skills training, women empowerment, community Wi-Fi, teacher training, and more.",
};

export default async function ProgrammesPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("programmes")
    .select("id, slug, title, category, short_description, cover_image_url")
    .eq("is_published", true)
    .order("sort_order");

  return (
    <>
      <PageHero
        eyebrow="What We Do"
        title="Our Programmes"
        description="Targeted initiatives building digital skills at every level, from schools and communities to organisations and workforce teams."
        image="/images/heroes/programmes.webp"
      />
      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          <ProgrammeExplorer programmes={(data ?? []) as ProgrammeCard[]} />
        </div>
      </section>
    </>
  );
}

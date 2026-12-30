import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowLeft } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { BlogPost } from "@/lib/types";
import type { Metadata } from "next";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("blog_posts")
    .select("title, excerpt, seo_title, meta_description, cover_image_url")
    .eq("slug", slug)
    .single();
  if (!data) return { title: "Post Not Found" };
  return {
    title: data.seo_title || data.title,
    description: data.meta_description || data.excerpt || undefined,
    openGraph: data.cover_image_url ? { images: [data.cover_image_url] } : undefined,
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const supabase = await createServerSupabaseClient();

  const { data } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .single();

  if (!data) notFound();
  const post = data as BlogPost;

  return (
    <>
      {/* Not PageHero: article titles run past 100 characters and need a smaller size than its h1. */}
      <section className={`gradient-dark pt-36 md:pt-44 ${post.cover_image_url ? "pb-36 md:pb-52" : "pb-16 md:pb-20"}`}>
        <div className="mx-auto max-w-5xl px-6">
          <FadeIn>
            <Link
              href="/blog"
              className="mb-6 inline-flex min-h-11 items-center gap-2 font-ui text-sm text-white/70 transition-colors hover:text-white"
            >
              <ArrowLeft size={15} /> All Posts
            </Link>
            <h1 className="max-w-4xl text-[clamp(2rem,4.2vw,3.25rem)] font-bold text-white">{post.title}</h1>
            {(post.published_at || post.read_time) && (
              <p className="mt-7 flex flex-wrap gap-x-5 gap-y-1 font-ui text-sm text-white/70">
                {post.published_at && (
                  <time dateTime={post.published_at}>
                    {new Date(post.published_at).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" })}
                  </time>
                )}
                {post.read_time && <span>{post.read_time}</span>}
              </p>
            )}
          </FadeIn>
        </div>
      </section>

      <section className="bg-white pb-20 md:pb-28">
        {post.cover_image_url && (
          <div className="relative mx-auto -mt-24 max-w-5xl px-6 md:-mt-36">
            <div className="relative aspect-video overflow-hidden rounded-[22px] bg-light-gray shadow-lift md:aspect-[2/1] md:rounded-[28px]">
              <Image
                src={post.cover_image_url}
                alt={post.title}
                fill
                priority
                sizes="(min-width: 1024px) 976px, 100vw"
                className="object-cover"
              />
            </div>
          </div>
        )}
        <div className="mx-auto max-w-3xl px-6 pt-14 md:pt-20">
          <article className="prose-t4a">
            {post.body
              ?.split("\n")
              .filter((paragraph) => paragraph.trim())
              .map((paragraph, i) => <p key={i}>{paragraph}</p>)}
          </article>
          <div className="mt-14 border-t border-pale-silver pt-8">
            <Link href="/blog" className="btn btn-secondary">
              <ArrowLeft size={16} /> All Posts
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}

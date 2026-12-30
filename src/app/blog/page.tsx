import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { FadeIn } from "@/components/ui/FadeIn";
import { PageHero } from "@/components/ui/PageHero";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { BlogPost } from "@/lib/types";
import type { Metadata } from "next";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Blog",
  description: "News, stories, and updates from Tek4All's community and programmes.",
};

function PostMeta({ post }: { post: BlogPost }) {
  if (!post.published_at && !post.read_time) return null;
  return (
    <p className="flex flex-wrap gap-x-4 gap-y-1 font-ui text-sm text-dark-steel">
      {post.published_at && (
        <time dateTime={post.published_at}>
          {new Date(post.published_at).toLocaleDateString("en-NG", { year: "numeric", month: "long", day: "numeric" })}
        </time>
      )}
      {post.read_time && <span>{post.read_time}</span>}
    </p>
  );
}

export default async function BlogPage() {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase
    .from("blog_posts")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false });

  const [featured, ...rest] = (data ?? []) as BlogPost[];

  return (
    <>
      <PageHero
        eyebrow="Stories & Updates"
        title="Blog"
        description="News, stories, and updates from our community."
        image="/images/heroes/blog.webp"
      />

      <section className="bg-soft-white py-20 md:py-28">
        <div className="mx-auto max-w-7xl px-6">
          {!featured ? (
            <FadeIn className="mx-auto flex max-w-md flex-col items-center text-center">
              <Image src="/images/art/empty-recess.webp" alt="" width={640} height={480} className="mb-8 h-auto w-72 rounded-[22px]" />
              <p className="mb-2 font-heading text-xl font-semibold text-graphite">No posts yet.</p>
              <p className="text-dark-steel">Blog posts will appear here once published from the admin panel.</p>
            </FadeIn>
          ) : (
            <>
              <FadeIn>
                <Link
                  href={`/blog/${featured.slug}`}
                  className="card card-link group grid overflow-hidden p-0 lg:grid-cols-[1.3fr_1fr]"
                >
                  <div className="relative aspect-video overflow-hidden bg-light-gray lg:aspect-auto lg:min-h-[440px]">
                    {featured.cover_image_url && (
                      <Image
                        src={featured.cover_image_url}
                        alt={featured.title}
                        fill
                        priority
                        sizes="(min-width: 1280px) 700px, (min-width: 1024px) 56vw, 100vw"
                        className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                      />
                    )}
                  </div>
                  <div className="flex flex-col p-7 md:p-10">
                    <PostMeta post={featured} />
                    <h2 className="mt-5 text-2xl font-semibold text-graphite md:text-[2rem]">{featured.title}</h2>
                    {featured.excerpt && (
                      <p className="mt-5 line-clamp-5 leading-relaxed text-dark-steel">{featured.excerpt}</p>
                    )}
                    <ArrowRight
                      size={22}
                      strokeWidth={1.8}
                      aria-hidden="true"
                      className="mt-8 text-graphite transition-transform duration-300 group-hover:translate-x-0.5 lg:mt-auto"
                    />
                  </div>
                </Link>
              </FadeIn>

              {rest.length > 0 && (
                <ul className="mt-12 border-t border-pale-silver md:mt-16">
                  {rest.map((post) => (
                    <li key={post.id} className="border-b border-pale-silver">
                      <FadeIn>
                        <Link
                          href={`/blog/${post.slug}`}
                          className="group grid gap-6 py-9 md:grid-cols-[1fr_15rem] md:items-center md:gap-12 md:py-11 lg:grid-cols-[1fr_19rem]"
                        >
                          <div>
                            <PostMeta post={post} />
                            <h2 className="mt-3 max-w-3xl text-xl font-semibold text-graphite decoration-steel decoration-1 underline-offset-[5px] group-hover:underline md:text-2xl">
                              {post.title}
                            </h2>
                            {post.excerpt && (
                              <p className="mt-3 line-clamp-3 max-w-2xl leading-relaxed text-dark-steel">{post.excerpt}</p>
                            )}
                          </div>
                          {post.cover_image_url && (
                            <div className="relative order-first aspect-video overflow-hidden rounded-[18px] bg-light-gray md:order-none md:aspect-[3/2]">
                              <Image
                                src={post.cover_image_url}
                                alt={post.title}
                                fill
                                sizes="(min-width: 1024px) 304px, (min-width: 768px) 240px, 100vw"
                                className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                              />
                            </div>
                          )}
                        </Link>
                      </FadeIn>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}

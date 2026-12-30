import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { FileText, Users, ImageIcon, BookOpen, MessageSquare, Handshake, BarChart3, Share2, Eye, ArrowUpRight, TrendingUp } from "lucide-react";
import Link from "next/link";

export default async function AdminDashboard() {
  const supabase = await createServerSupabaseClient();

  // Check role - non-super_admin gets redirected
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/admin/login");

  // Redirect non-super_admin to their allowed area
  if (profile.role === "blog_editor") redirect("/admin/blog");
  if (profile.role === "site_admin") redirect("/admin/blog");

  // Super admin - fetch all stats
  const [programmes, team, partners, albums, photos, posts, forms, unreadForms, socialPosts, stats, recentForms] = await Promise.all([
    supabase.from("programmes").select("id", { count: "exact", head: true }),
    supabase.from("team_members").select("id", { count: "exact", head: true }),
    supabase.from("partner_logos").select("id", { count: "exact", head: true }),
    supabase.from("gallery_albums").select("id", { count: "exact", head: true }),
    supabase.from("gallery_photos").select("id", { count: "exact", head: true }),
    supabase.from("blog_posts").select("id", { count: "exact", head: true }),
    supabase.from("form_submissions").select("id", { count: "exact", head: true }),
    supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("is_read", false),
    supabase.from("social_posts").select("id", { count: "exact", head: true }),
    supabase.from("impact_stats").select("id", { count: "exact", head: true }),
    supabase.from("form_submissions").select("*").order("created_at", { ascending: false }).limit(5),
  ]);

  // Form submissions by type
  const [contactForms, partnerForms, volunteerForms, newsletterForms] = await Promise.all([
    supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("form_type", "contact"),
    supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("form_type", "partnership"),
    supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("form_type", "volunteer"),
    supabase.from("form_submissions").select("id", { count: "exact", head: true }).eq("form_type", "newsletter"),
  ]);

  const contentStats = [
    { label: "Programmes", count: programmes.count ?? 0, icon: FileText, href: "/admin/programmes" },
    { label: "Team Members", count: team.count ?? 0, icon: Users, href: "/admin/team" },
    { label: "Partners", count: partners.count ?? 0, icon: Handshake, href: "/admin/partners" },
    { label: "Gallery Albums", count: albums.count ?? 0, icon: ImageIcon, href: "/admin/gallery" },
    { label: "Blog Posts", count: posts.count ?? 0, icon: BookOpen, href: "/admin/blog" },
    { label: "Social Posts", count: socialPosts.count ?? 0, icon: Share2, href: "/admin/social" },
  ];

  const submissionStats = [
    { label: "Contact", count: contactForms.count ?? 0 },
    { label: "Partnership", count: partnerForms.count ?? 0 },
    { label: "Volunteer", count: volunteerForms.count ?? 0 },
    { label: "Newsletter", count: newsletterForms.count ?? 0 },
  ];

  const recent = (recentForms.data ?? []) as Array<{
    id: string;
    form_type: string;
    data: Record<string, string>;
    is_read: boolean;
    created_at: string;
  }>;

  const metrics = [
    { label: "Total Submissions", count: forms.count ?? 0, icon: MessageSquare, unread: unreadForms.count ?? 0 },
    { label: "Gallery Photos", count: photos.count ?? 0, icon: Eye, unread: 0 },
    { label: "Impact Stats", count: stats.count ?? 0, icon: BarChart3, unread: 0 },
  ];

  return (
    <div>
      <div className="mb-10">
        <h1 className="text-2xl font-bold text-graphite md:text-3xl">Dashboard</h1>
        <p className="mt-2 text-dark-steel">Welcome back. Here&apos;s what&apos;s happening with Tek4All.</p>
      </div>

      <div className="mb-12 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="card md:p-6">
            <div className="mb-6 flex items-start justify-between">
              <span className="icon-tile">
                <metric.icon size={21} strokeWidth={1.8} aria-hidden="true" />
              </span>
              {metric.unread > 0 && (
                <span className="rounded-full bg-matte-black px-3 py-1 font-ui text-xs font-medium text-white">
                  {metric.unread} new
                </span>
              )}
            </div>
            <p className="font-heading text-3xl font-semibold tabular-nums text-graphite">{metric.count}</p>
            <p className="mt-1 text-sm text-dark-steel">{metric.label}</p>
          </div>
        ))}

        <Link
          href="https://vercel.com/tekforallorg-dotcoms-projects/tek4all-website/analytics"
          target="_blank"
          className="card card-link flex flex-col md:p-6"
        >
          <div className="mb-6 flex items-start justify-between">
            <span className="icon-tile">
              <TrendingUp size={21} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <ArrowUpRight size={18} className="text-dark-steel" aria-hidden="true" />
          </div>
          <p className="mt-auto font-heading text-lg font-semibold text-graphite">Web Analytics</p>
          <p className="mt-1 text-sm text-dark-steel">View on Vercel →</p>
        </Link>
      </div>

      <div className="mb-12">
        <h2 className="mb-5 text-xl font-semibold text-graphite">Content</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {contentStats.map((stat) => (
            <Link key={stat.label} href={stat.href} className="card card-link group flex items-center gap-4 p-5 md:p-5">
              <stat.icon size={21} strokeWidth={1.8} className="ml-1 shrink-0 text-graphite" aria-hidden="true" />
              <span className="flex-1 text-graphite">{stat.label}</span>
              <span className="font-heading text-2xl font-semibold tabular-nums text-graphite">{stat.count}</span>
              <ArrowUpRight
                size={16}
                className="shrink-0 text-steel transition-colors group-hover:text-graphite"
                aria-hidden="true"
              />
            </Link>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="card">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-xl font-semibold text-graphite">Submissions by Type</h2>
            <Link
              href="/admin/forms"
              className="-my-2 inline-flex min-h-11 items-center font-ui text-sm font-medium text-dark-steel transition-colors hover:text-graphite"
            >
              View all →
            </Link>
          </div>
          <div className="space-y-5">
            {submissionStats.map((s) => {
              const total = (forms.count ?? 1) || 1;
              const pct = Math.round((s.count / total) * 100);
              return (
                <div key={s.label}>
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="font-medium text-graphite">{s.label}</span>
                    <span className="tabular-nums text-dark-steel">{s.count}</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-pale-silver">
                    <div className="h-1.5 rounded-full bg-matte-black" style={{ width: `${Math.max(pct, 2)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card">
          <h2 className="mb-4 flex min-h-7 items-center text-xl font-semibold text-graphite">Recent Activity</h2>
          {recent.length === 0 ? (
            <p className="text-dark-steel">No recent submissions.</p>
          ) : (
            <ul className="divide-y divide-pale-silver">
              {recent.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3.5">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${item.is_read ? "bg-pale-silver" : "bg-matte-black"}`}>
                    {!item.is_read && <span className="sr-only">Unread</span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-graphite">
                      {item.data.name || item.data.email || "Anonymous"}
                    </p>
                    <p className="text-[13px] text-dark-steel">
                      {new Date(item.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full border border-pale-silver bg-soft-white px-3 py-1 font-ui text-xs font-medium capitalize text-graphite">
                    {item.form_type}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

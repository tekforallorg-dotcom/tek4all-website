import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { AdminSidebar } from "@/components/admin/AdminSidebar";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/admin/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile) {
    redirect("/admin/login");
  }

  return (
    <div className="min-h-screen bg-soft-white">
      <AdminSidebar
        userName={profile.full_name || profile.email}
        userRole={profile.role}
      />
      <main className="min-h-screen lg:ml-64">
        <div className="max-w-7xl px-6 pb-16 pt-20 md:px-8 lg:pt-10">{children}</div>
      </main>
    </div>
  );
}

"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  FileText,
  Users,
  Handshake,
  ImageIcon,
  BookOpen,
  MessageSquare,
  BarChart3,
  Share2,
  Link2,
  Settings,
  Menu,
  X,
  LogOut,
  GraduationCap,
  HeartHandshake,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { UserRole } from "@/lib/types";

interface AdminSidebarProps {
  userName: string;
  userRole: UserRole;
}

const NAV_ITEMS = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, roles: ["super_admin"] },
  { href: "/admin/programmes", label: "Programmes", icon: FileText, roles: ["super_admin"] },
  { href: "/admin/team", label: "Team", icon: Users, roles: ["super_admin"] },
  { href: "/admin/partners", label: "Partners", icon: Handshake, roles: ["super_admin"] },
  { href: "/admin/gallery", label: "Gallery", icon: ImageIcon, roles: ["super_admin", "site_admin"] },
  { href: "/admin/blog", label: "Blog", icon: BookOpen, roles: ["super_admin", "site_admin", "blog_editor"] },
  { href: "/admin/stats", label: "Impact Stats", icon: BarChart3, roles: ["super_admin"] },
  { href: "/admin/social", label: "Social Posts", icon: Share2, roles: ["super_admin"] },
  { href: "/admin/links", label: "Links Page", icon: Link2, roles: ["super_admin"] },
  { href: "/admin/forms", label: "Submissions", icon: MessageSquare, roles: ["super_admin"] },
  { href: "/admin/trainers", label: "Trainer Pool", icon: GraduationCap, roles: ["super_admin"] },
  { href: "/admin/volunteers", label: "Volunteers", icon: HeartHandshake, roles: ["super_admin"] },
  { href: "/admin/settings", label: "Settings", icon: Settings, roles: ["super_admin"] },
];

export function AdminSidebar({ userName, userRole }: AdminSidebarProps) {
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  const filteredItems = NAV_ITEMS.filter((item) =>
    item.roles.includes(userRole)
  );

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/admin/login";
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="border-b border-pale-silver py-5 pl-[76px] pr-6 lg:pl-6">
        <Link href="/admin" className="flex items-center gap-3">
          <Image
            src="/images/tek4all-logo.jpg"
            alt="Tek4All"
            width={120}
            height={36}
            className="h-8 w-auto"
          />
        </Link>
        <p className="mt-1 font-ui text-xs text-dark-steel">
          Admin Panel
        </p>
      </div>

      {/* Nav */}
      <nav aria-label="Admin" className="flex-1 space-y-1 overflow-y-auto p-4">
        {filteredItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/admin" && pathname.startsWith(item.href));
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsOpen(false)}
              aria-current={isActive ? "page" : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-[14px] px-3.5 font-ui text-sm font-medium transition-colors ${
                isActive ? "bg-matte-black text-white" : "text-dark-steel hover:bg-light-gray hover:text-graphite"
              }`}
            >
              <item.icon size={18} strokeWidth={1.8} aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User */}
      <div className="border-t border-pale-silver p-4">
        <div className="mb-3 flex items-center gap-3 px-2">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-graphite font-ui text-sm font-medium text-white">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-graphite">
              {userName}
            </p>
            <p className="text-xs capitalize text-dark-steel">
              {userRole.replace("_", " ")}
            </p>
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="btn btn-secondary btn-sm w-full"
        >
          <LogOut size={16} />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile toggle */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="btn btn-secondary btn-sm fixed left-4 top-4 z-50 w-11 px-0 shadow-soft lg:hidden"
        aria-label="Toggle admin menu"
        aria-expanded={isOpen}
        aria-controls="admin-sidebar"
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="soft-in fixed inset-0 z-40 bg-matte-black/45 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        id="admin-sidebar"
        className={`fixed left-0 top-0 z-40 h-full w-64 border-r border-pale-silver bg-white transition-[translate,visibility] duration-200 lg:visible lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "invisible -translate-x-full"
        }`}
      >
        {sidebarContent}
      </aside>
    </>
  );
}

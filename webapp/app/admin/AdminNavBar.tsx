"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Archive, Home, LayoutDashboard, Users, MapPin, FileEdit, LogOut, ClipboardList, ShieldCheck } from "lucide-react";
import { useSignOut } from "@/hooks/useSignOut";
import { navigate } from "@/components/HeaderDropdown";

export default function AdminNavBar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const { signOut, error: signOutError } = useSignOut(() => navigate("/login"));

  const navItems = [
    { name: "Dashboard", href: "/admin/dashboard", icon: <LayoutDashboard className="w-4 h-4 text-menu-icon" />, description: "View analytics and stats" },
    { name: "Account Management", href: "/admin/account-management", icon: <Users className="w-4 h-4 text-menu-icon" />, description: "Manage user accounts" },
    { name: "Sites", href: "/admin/sites", icon: <MapPin className="w-4 h-4 text-menu-icon" />, description: "View and edit all sites" },
    { name: "Reports", href: "/reports", icon: <ClipboardList className="w-4 h-4 text-menu-icon" />, description: "View all inspection reports" },
    { name: "Archived Reports", href: "/admin/reports/archived", icon: <Archive className="w-4 h-4 text-menu-icon" />, description: "Restore or delete reports" },
    { name: "Form Editor", href: "/admin/form-editor", icon: <FileEdit className="w-4 h-4 text-menu-icon" />, description: "Edit inspection forms" },
    { name: "Access terms", href: "/admin/access-terms", icon: <ShieldCheck className="w-4 h-4 text-menu-icon" />, description: "Edit access terms" },
  ];

  return (
    <nav className="classic-header-gradient text-white px-6 py-4 flex items-center justify-between gap-2 relative">
      {/* Left side - Home button */}
      <Link
        href="/sites"
        className="w-11 h-11 rounded-full border border-white/25 flex items-center justify-center transition-all hover:bg-white/10 hover:border-white/40"
      >
        <Home className="w-5 h-5 text-white transition-colors" />
      </Link>
    
      {/* Hamburger Menu - always visible */}
      <button
        className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center gap-[5px] transition-all
        ${menuOpen
            ? 'bg-white/15 border-white/40'
            : 'bg-transparent border-white/25 hover:bg-white/10'
        }`}
        title = "admin dropdown menu"
        onClick={() => setMenuOpen(!menuOpen)}
      >
        {/* Animated hamburger → X */}
        <span className={`block w-[18px] h-[1.5px] bg-white rounded-full transition-all duration-200
          ${menuOpen ? 'translate-y-[6.5px] rotate-45' : ''}`}
        />
        <span className={`block w-[18px] h-[1.5px] bg-white rounded-full transition-all duration-200
          ${menuOpen ? 'opacity-0' : ''}`}
        />
        <span className={`block w-[18px] h-[1.5px] bg-white rounded-full transition-all duration-200
          ${menuOpen ? '-translate-y-[6.5px] -rotate-45' : ''}`}
        />
      </button>

      {menuOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 z-40"
            onClick={() => setMenuOpen(false)}
          />

          <div className="absolute right-0 top-[calc(100%+8px)] w-60 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden z-50">

            {/* Admin pages */}
            <div className="py-1.5">
              <p className="text-[10.5px] font-semibold uppercase tracking-widest text-black/30 px-4 pt-2 pb-1">
                Admin
              </p>
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors ${
                    pathname === item.href ? 'bg-menu-surface' : ''
                  }`}
                >
                  <span className="w-8 h-8 rounded-lg bg-menu-surface flex items-center justify-center flex-shrink-0">
                    {item.icon}
                  </span>
                  <div className="text-left">
                    <span className={`text-sm text-input-ink ${pathname === item.href ? 'font-semibold' : 'font-medium'}`}>
                      {item.name}
                    </span>
                    <p className="text-xs text-black/40">{item.description}</p>
                  </div>
                </Link>
              ))}
            </div>

            <div className="py-1.5 border-t border-black/[0.07]">
              <button
                onClick={async () => {
                  if (await signOut()) setMenuOpen(false);
                }}
                className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-error-surface-soft transition-colors"
              >
                <span className="w-8 h-8 rounded-lg bg-error-surface-soft flex items-center justify-center flex-shrink-0">
                  <LogOut className="w-4 h-4 text-signout" />
                </span>
                <span className="text-sm font-medium text-signout">Logout</span>
              </button>
              {signOutError && (
                <p role="alert" className="px-4 pb-2 text-xs text-signout">{signOutError}</p>
              )}
            </div>

          </div>
        </>
      )}
    </nav>
  );
}

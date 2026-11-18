"use client";

import { useSignOut } from "@/hooks/useSignOut";
import { usePathname } from "next/navigation";
import { Mail, LogOut, BadgeInfo, Images, House, ShieldUser, UserRound, ClipboardList} from 'lucide-react';
import { createClient } from '@/utils/supabase/client';


import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';


interface UserNavBarProps {
  onStartTutorial?: () => void;
}

const ROUTES = {
  home: "/sites",
  gallery: "/gallery",
  profile: "/profile",
  reports: "/reports"
};

async function getCurrentUser(): Promise<{ email: string; role: string; name: string; avatar: string} | null> {
  try {
    const supabase = createClient();
    
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    
    if (sessionError || !session?.user) {
      return null;
    }
    
    const email = session.user.email ?? '';
    const role = session.user.app_metadata?.role ?? 'steward';
    const name  = session.user.user_metadata?.full_name ?? '';
    const avatar = session.user.user_metadata?.avatar_url ?? '';
    
    return {
      email,
      role,
      name,
      avatar
    };
  } catch {
    return null;
  }
}

export const navigate = (url: string) => {
    window.location.href = url;
};

export default function UserNavBar({ onStartTutorial }: UserNavBarProps) {

    const [currentUser, setCurrentUser] = useState<{ email: string; role: string; name:string; avatar:string } | null>(null);
    const [menuOpen, setMenuOpen] = useState(false);
    
    const pathname = usePathname();

    const router = useRouter();

    const { signOut, error: signOutError } = useSignOut(() => navigate('/login'));

    useEffect(() => {
    const fetchUser = async () => {
        try {
        const user = await getCurrentUser();
        setCurrentUser(user);
        } catch {
        setCurrentUser(null);
        } 
    };
    fetchUser();
    }, []);



  return (
        <div className="relative mt-4">
        <button
            onClick={() => setMenuOpen(!menuOpen)}
            title="Open menu"
            className={`w-11 h-11 rounded-full border flex flex-col items-center justify-center gap-[5px] transition-all
            ${menuOpen
                ? 'bg-white/15 border-white/40'
                : 'bg-transparent border-white/25 hover:bg-white/10'
            }`}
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
            {/* Backdrop - closes menu on outside click */}
            <div
                className="fixed inset-0 z-40"
                onClick={() => setMenuOpen(false)}
            />

            <div className="absolute right-0 top-[calc(100%+8px)] w-60 bg-white rounded-xl shadow-xl border border-black/10 overflow-hidden z-50">

                {/* Admin section - only for admins */}
                {currentUser?.role === 'admin' && (
                <div className="py-1.5 border-b border-black/[0.07]">
                    <p className="text-[10.5px] font-semibold uppercase tracking-widest text-black/30 px-4 pt-2 pb-1">
                    Admin
                    </p>
                    <button
                    onClick={() => { setMenuOpen(false); router.push('/admin/dashboard'); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                    >
                    <span className="w-8 h-8 rounded-lg bg-menu-surface flex items-center justify-center flex-shrink-0">
                        <ShieldUser className="w-4 h-4 text-menu-icon" />
                    </span>
                    <div className="text-left">
                    <span className="text-sm font-medium text-input-ink">Admin</span>
                    <p className="text-xs text-black/40">Go to admin dashboard</p>
                    </div>
                    
                    </button>
                    </div>
                    )}
                    <div className="py-1.5 border-b border-black/[0.07]">
                    <p className="text-[10.5px] font-semibold uppercase tracking-widest text-black/30 px-4 pt-2 pb-1">
                        Pages
                    </p>
                    {/* Routes */}
                    <button
                    onClick={() => {
                        setMenuOpen(false);
                        router.push(ROUTES.home);
                    }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                    >
                    <span className="w-8 h-8 rounded-lg bg-menu-surface flex items-center justify-center flex-shrink-0">
                        <House className="w-4 h-4 text-menu-icon" />
                    </span>

                    <div className="text-left">
                        <span
                        className={`text-sm text-input-ink ${
                            pathname == ROUTES.home ? "font-bold" : "font-medium"
                        }`}
                        >
                        Home
                        </span>
                        <p className="text-xs text-black/40">Go to Homepage</p>
                    </div>
                    </button>
                    <button
                    onClick={() => { setMenuOpen(false); router.push(ROUTES.profile); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                    >
                    <span className="w-8 h-8 rounded-lg bg-menu-surface flex items-center justify-center flex-shrink-0">
                        <UserRound className="w-4 h-4 text-menu-icon" />
                    </span>
                    <div className="text-left">
                    <span className={`text-sm text-input-ink ${pathname == ROUTES.profile ? "font-bold" : "font-medium"}`}>
                        My profile
                    </span>
                    <p className="text-xs text-black/40">View your contributions</p>
                    </div>
                    </button>
                    <button
                    onClick={() => { setMenuOpen(false); router.push(ROUTES.reports); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                    >
                    <span className="w-8 h-8 rounded-lg bg-menu-surface flex items-center justify-center flex-shrink-0">
                        <ClipboardList className="w-4 h-4 text-menu-icon" />
                    </span>
                    <div className="text-left">
                    <span className={`text-sm text-input-ink ${
                            pathname == ROUTES.reports ? "font-bold" : "font-medium"
                    }`}>
                        All reports
                    </span>
                    <p className="text-xs text-black/40">Browse every inspection report</p>
                    </div>
                    </button>
                    <button
                    onClick={() => { setMenuOpen(false);router.push(ROUTES.gallery); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                    >
                    <span className="w-8 h-8 rounded-lg bg-menu-surface flex items-center justify-center flex-shrink-0">
                        <Images className="w-4 h-4 text-menu-icon" />
                    </span>
                    <div className="text-left">
                    <span className={`text-sm text-input-ink ${
                            pathname == ROUTES.gallery ? "font-bold" : "font-medium"
                    }`}>
                        Image gallery
                    </span>
                    <p className="text-xs text-black/40">Go to gallery</p>
                    </div>
                    </button>
                </div>


                {/* Help section */}
                <div className="py-1.5 border-b border-black/[0.07]">
                <p className="text-[10.5px] font-semibold uppercase tracking-widest text-black/30 px-4 pt-2 pb-1">
                    Help
                </p>
                <button
                    onClick={() => { setMenuOpen(false); onStartTutorial?.(); }}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                >
                    <span className="w-8 h-8 rounded-lg bg-menu-info-surface flex items-center justify-center flex-shrink-0">
                    <BadgeInfo className="w-4 h-4 text-menu-info-ink" />
                    </span>
                    <div className="text-left">
                    <p className="text-sm font-medium text-input-ink">App tutorial</p>
                    <p className="text-xs text-black/40">Replay the walkthrough</p>
                    </div>
                </button>
                <a
                    href="mailto:devteams@sapaastewards.com"
                    onClick={() => setMenuOpen(false)}
                    className="w-full flex items-center gap-3 px-4 py-2.5 hover:bg-menu-hover transition-colors"
                >
                    <span className="w-8 h-8 rounded-lg bg-menu-info-surface flex items-center justify-center flex-shrink-0">
                    <Mail className="w-4 h-4 text-menu-info-ink" />
                    </span>
                    <div className="text-left">
                    <p className="text-sm font-medium text-input-ink">Contact us</p>
                    <p className="text-xs text-black/40">Send us a message</p>
                    </div>
                </a>
                </div>

                {/* Logout */}
                <div className="py-1.5">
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
        </div>
  );
}

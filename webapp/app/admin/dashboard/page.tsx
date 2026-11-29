"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Image from 'next/image';
import AdminNavBar from "../AdminNavBar";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useRouter } from 'next/navigation';
import { takeBackDestination } from '@/lib/navigationStack';
import ActiveSirSummary from "./ActiveSirSummary";

export default function Dashboard() {
  const router = useRouter();
  const [galleryImageCount, setGalleryImageCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const fetchGalleryCount = async () => {
      try {
        const counts = await Promise.all(["/api/gallery?count=1", "/api/homepage-images?count=1"].map(async (url) => {
          const response = await fetch(url);
          if (!response.ok) throw new Error("Failed to load image count");
          const { count } = await response.json();
          if (!Number.isSafeInteger(count) || count < 0) throw new Error("Invalid image count");
          return count as number;
        }));
        if (active) setGalleryImageCount(counts.reduce((total, count) => total + count, 0));
      } catch (err) {
        console.error("Gallery count error:", err);
      }
    };

    void fetchGalleryCount();
    return () => { active = false; };
  }, []);

  const handleBack = () => router.push(takeBackDestination());

  return (
    <ProtectedRoute requireAdmin>
      <div className="min-h-screen classic-page-gradient">
        <div className="classic-header-gradient text-white px-4 sm:px-6 py-4 shadow-lg">
          <div className="max-w-7xl mx-auto">
            {/* Back button */}
            <button
              onClick = {handleBack}
              className="flex items-center gap-1.5 text-on-brand hover:text-white transition-colors mb-4 group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              <span className="text-sm font-medium">Back</span>
            </button>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-3">
              {/* Left: icon + title + subtitle */}
              <div className="flex items-start sm:items-center gap-3 sm:gap-4">
                <Image
                  src="/images/sapaa-icon-white.png"
                  alt="SAPAA"
                  width={140}
                  height={140}
                  priority
                  className="h-12 sm:h-16 w-auto flex-shrink-0 opacity-100 mt-1"
                />
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold mt-3">Admin Dashboard</h1>
                  <p className="text-border-soft text-sm sm:text-base mt-0.5 max-w-md">
                    Monitor and analyze site inspection data
                  </p>
                </div>
              </div>
              {/* Right: navbar - rendered inline, bg overridden to transparent */}
              <div className="w-full sm:w-auto [&>nav]:bg-none [&>nav]:bg-transparent [&>nav]:shadow-none [&>nav]:px-0 [&>nav]:py-0">
                <AdminNavBar />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-6 py-8 space-y-6">
          <ActiveSirSummary galleryImageCount={galleryImageCount} />
        </div>
      </div>
    </ProtectedRoute>
  );
}

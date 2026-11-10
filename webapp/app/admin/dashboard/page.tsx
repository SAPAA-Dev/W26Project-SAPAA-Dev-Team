"use client";

import { useEffect, useState } from "react";
import { ArrowLeft } from "lucide-react";
import Image from 'next/image';
import AdminNavBar from "../AdminNavBar";
import ExportAllFilesButton from "@/components/ExportAllFilesButton";
import ProtectedRoute from "@/components/ProtectedRoute";
import { useRouter } from 'next/navigation';
import { takeBackDestination } from '@/lib/navigationStack';
import ActiveSirSummary from "./ActiveSirSummary";

type GalleryItem = {
  id: string;
  response_id?: string | null;
  question_id?: string | null;
  caption?: string | null;
  identifier?: string | null;
  date?: string | null;
  storage_key: string;
  file_size_bytes?: number | null;
  imageUrl: string;
  content_type?: string | null;
  photographer?: string | null;
  filename?: string | null;
  site_name?: string | null;
  site_id?: string | null;
};

export default function Dashboard() {
  const router = useRouter();
  const [items, setItems] = useState<GalleryItem[]>([]);

  useEffect(() => {
    const fetchGallery = async () => {
      try {
        const res = await fetch("/api/gallery");
        const data = await res.json();

        const res1 = await fetch("/api/homepage-images");
        const data1 = await res1.json();

        if ((!res.ok)) {
          throw new Error(data.error || "Failed to load gallery");
        }

        if ((!res1.ok)) {
          throw new Error(data1.error || "Failed to load homepage-images");
        }

        const allItems = [
          ...(data.items || []).map((item: GalleryItem & { created_at?: string | null }) => ({
            ...item,
            _sortDate: item.created_at ?? item.date ?? "",
          })),
          ...(data1.items || []).map((item: GalleryItem & { created_at?: string | null }) => ({
            ...item,
            _sortDate: item.date ?? item.created_at ?? "",
          })),
        ].sort((a, b) => new Date(b._sortDate).getTime() - new Date(a._sortDate).getTime());

        setItems(allItems || []);
      } catch (err) {
        console.error("Gallery fetch error:", err);
      }
    };

    fetchGallery();
  }, []);

  const handleBack = () => router.push(takeBackDestination());

  return (
    <ProtectedRoute requireAdmin>
      <div className="min-h-screen bg-gradient-to-br from-[#F7F2EA] via-[#E4EBE4] to-[#F7F2EA]">
        <div className="bg-gradient-to-r from-[#254431] to-[#356B43] text-white px-4 sm:px-6 py-4 shadow-lg">
          <div className="max-w-7xl mx-auto">
            {/* Back button */}
            <button
              onClick = {handleBack}
              className="flex items-center gap-1.5 text-[#86A98A] hover:text-white transition-colors mb-4 group"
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
                  <p className="text-[#E4EBE4] text-sm sm:text-base mt-0.5 max-w-md">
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
          <ExportAllFilesButton />
          <ActiveSirSummary galleryImageCount={items.length} />
        </div>
      </div>
    </ProtectedRoute>
  );
}

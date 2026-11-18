"use client";
import { useEffect, useState } from "react";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { CheckCircle, X } from "lucide-react";

export function SubmissionToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const [text, setText] = useState("");
  const [description, setDescription] = useState("");

  useEffect(() => {
    if (searchParams.get("submitted") === "true") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- shows the toast in response to the URL flag, which is only known after navigation
      setText("Report Submitted!");
      setDescription("Your site inspection has been recorded!");
      setVisible(true);
      router.replace(pathname, { scroll: false });
      const t = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(t);
    }
    
    if (searchParams.get("edited") === "true") {
      setText("Report Edited!");
      setDescription("Your site inspection has been edited!");
      setVisible(true);
      router.replace(pathname, { scroll: false });
      const t = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(t);
    }

    if (searchParams.get("image-upload") === "true") {
      setText("Image Uploaded!");
      setDescription("Your image has been uploaded!");
      setVisible(true);
      router.replace(pathname, { scroll: false });
      const t = setTimeout(() => setVisible(false), 3000);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when the query flags change; re-running on pathname could re-show the toast
  }, [searchParams]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[200] animate-in slide-in-from-bottom-4 fade-in duration-300">
      <div className="flex items-center gap-3 bg-brand-deep text-white px-5 py-4 rounded-2xl shadow-xl border border-white/10 min-w-[320px]">
        <div className="w-8 h-8 bg-brand-primary rounded-full flex items-center justify-center flex-shrink-0">
          <CheckCircle className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-sm">{text}</p>
          <p className="text-xs text-border-soft/80 mt-0.5">{description}</p>
        </div>
        <button
          onClick={() => setVisible(false)}
          className="w-7 h-7 rounded-lg hover:bg-white/10 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
"use client";

import { useState, useRef, useCallback, useEffect, useId } from "react";
import { useDialog } from '@/app/v2/_components/flows/ui';
import { useListbox } from '@/hooks/useListbox';
import { useRouter } from 'next/navigation';
import { edmontonToday } from '@/lib/dates';
import { fileChecksumCRC32 } from '@/utils/media/fileChecksum';
import { PHOTO_UPLOAD_TYPES } from '@/utils/media/photoUploadTypes';
import { getSitesOnline } from "@/utils/supabase/sites";
import { getCurrentUserUid } from "@/utils/supabase/users";
import { insertHomepageImageUpload } from "@/utils/supabase/media";
import { Upload, X, Search, Trash2, Image as ImageIcon, ChevronLeft, ChevronRight, AlertCircle } from "lucide-react";

interface Site {
  id: number;
  name: string;
  county?: string;
}

interface FileEntry {
  id: string;
  file: File;
  preview: string;
  site: Site | null;
  siteSearch: string;
  siteDropdownOpen: boolean;
  date: string;
  who: string;
  created_at: string;
  identifier: string;
  caption: string;
}

const PHOTO_TYPE_HINT = 'JPEG, PNG or WebP';
const UNSUPPORTED_PHOTO = `Choose ${PHOTO_TYPE_HINT} images. Other file types were not added.`;

function generateFilename(site: Site | null, date: string, who: string, identifier: string): string {
  const parts = [
    site?.name?.replace(/[^a-zA-Z0-9]/g, "") ?? "Site",
    date ?? "",
    who.replace(/\s+/g, "") || "Unknown",
    identifier.replace(/\s+/g, "") || "Image",
  ].filter(Boolean);
  return parts.join("-") + ".jpg";
}

export default function UploadImages({ open, onClose, onUploaded }: { open?: boolean; onClose?: () => void; onUploaded?: () => void } = {}) {
  const [modalOpen, setModalOpen] = useState(false);
  const isOpen = open ?? modalOpen;
  const [allSites, setAllSites] = useState<Site[]>([]);
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [dragging, setDragging] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const siteInputRef = useRef<HTMLInputElement>(null);
  const clearSiteRef = useRef<HTMLButtonElement>(null);
  const pendingFocusRef = useRef<'site' | 'clear' | null>(null);
  const fieldId = useId();
  const handleNativeClose = useDialog(dialogRef, isOpen);

  const today = edmontonToday();
  const router = useRouter();

  const handleOpen = () => setModalOpen(true);
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    getSitesOnline().then((data) => {
      if (active) setAllSites((data ?? []).map((site) => ({ id: site.id, name: site.namesite, county: site.county ?? undefined })));
    }).catch(() => { if (active) setUploadError('The site list did not load. Close this form and try again.'); });
    return () => { active = false; };
  }, [isOpen]);

  const handleClose = () => {
    if (isSubmitting) return;
    onClose?.();
    setModalOpen(false);
    setFiles([]);
    setCurrentIndex(0);
    setUploadError(null);
  };

  const makeEntry = (f: File): FileEntry => ({
    id: crypto.randomUUID(),
    file: f,
    preview: URL.createObjectURL(f),
    site: null,
    siteSearch: "",
    siteDropdownOpen: false,
    date: today,
    who: "",
    created_at: "",
    identifier: "",
    caption: "",
  });

  const addFiles = (newFiles: FileList | null) => {
    if (!newFiles?.length) return;
    const selection = Array.from(newFiles);
    const imageFiles = selection.filter((file) => PHOTO_UPLOAD_TYPES.includes(file.type));
    if (imageFiles.length < selection.length) setUploadError(UNSUPPORTED_PHOTO);
    else setUploadError((current) => current === UNSUPPORTED_PHOTO ? null : current);
    if (imageFiles.length === 0) return;
    const newEntries = imageFiles.map(makeEntry);
    pendingFocusRef.current = 'site';
    setFiles((prev) => {
      const updated = [...prev, ...newEntries];
      setCurrentIndex(prev.length);
      return updated;
    });
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- addFiles is recreated each render; keeps the first-render instance (state setters plus first-render `today`) as before
  }, []);

  const updateField = (field: keyof FileEntry, value: unknown) => {
    setFiles((prev) =>
      prev.map((f, i) => (i === currentIndex ? { ...f, [field]: value } : f))
    );
  };

  const carryForward = () => {
    setFiles((previous) => previous.map((entry, index) => index <= currentIndex ? entry : {
      ...entry, site: previous[currentIndex].site, siteSearch: '', date: previous[currentIndex].date, who: previous[currentIndex].who,
    }));
  };

  const removeCurrentFile = () => {
    setFiles((prev) => {
      const updated = prev.filter((_, i) => i !== currentIndex);
      setCurrentIndex((ci) => Math.min(ci, Math.max(0, updated.length - 1)));
      return updated;
    });
  };

  const PRESIGN_ROUTE = "/api/s3/presign-homepage-images";

  async function getPresignedUrl(input: {
    filename: string;
    contentType: string;
    fileSize: number;
    checksumCRC32: string;
    siteId: number;
    siteName: string;
    date: string;
    photographer: string;
    identifier: string;
    caption: string;
  }) {
    const res = await fetch(PRESIGN_ROUTE, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.error || "Failed to get presigned URL");
    }
    return (await res.json()) as { uploadUrl: string; key: string };
  }

  async function uploadFileToS3(uploadUrl: string, file: File) {
    const putRes = await fetch(uploadUrl, {
      method: "PUT",
      mode: "cors",
      body: file,
    });
    if (!putRes.ok) {
      const text = await putRes.text().catch(() => "");
      throw new Error(`S3 upload failed (${putRes.status}): ${text}`);
    }
  }

  const handleUpload = async () => {
    if (!canUpload) return;
    setUploadError(null);
    setIsSubmitting(true);

    try {
      const userUid = await getCurrentUserUid();
      if (!userUid) throw new Error("User not authenticated");

      const rows: Array<{
        storage_key: string;
        filename: string;
        content_type: string;
        file_size_bytes: number;
        site_id: number;
        date: Date;
        photographer: string;
        identifier: string;
        caption: string;
        created_at: string;
      }> = [];

      for (const entry of files) {
        const generatedFilename = generateFilename(entry.site, entry.date, entry.who, entry.identifier);
        const file = entry.file;
        const created_at = new Date().toISOString();

        const { uploadUrl, key } = await getPresignedUrl({
          filename: generatedFilename,
          contentType: file.type,
          fileSize: file.size,
          checksumCRC32: await fileChecksumCRC32(file),
          siteId: entry.site!.id,
          caption: entry.caption,
          siteName: entry.site!.name,
          date: entry.date,
          photographer: entry.who,
          identifier: entry.identifier,
        });

        const filename = key.split("/").pop()!; 

        await uploadFileToS3(uploadUrl, file);

        rows.push({
          storage_key: key,
          filename,
          content_type: file.type,
          file_size_bytes: file.size,
          site_id: entry.site!.id,
          date: new Date(entry.date),
          photographer: entry.who,
          identifier: entry.identifier,
          caption: entry.caption,
          created_at: created_at,
        });
      }

      await insertHomepageImageUpload(rows);

      setModalOpen(false);
      setFiles([]);
      setCurrentIndex(0);
      onUploaded?.();
      onClose?.();
      if (!onUploaded) router.push(`/sites?image-upload=true`);
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Upload failed";
      setUploadError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const current = files[currentIndex];
  const filteredSites = current
    ? allSites.filter(
        (s) =>
          s.name.toLowerCase().includes(current.siteSearch.toLowerCase()) ||
          (s.county ?? "").toLowerCase().includes(current.siteSearch.toLowerCase())
      )
    : [];

  const isComplete = (f: FileEntry) =>
    f.site !== null &&
    f.date.trim() !== "" &&
    f.who.trim() !== "" &&
    f.identifier.trim() !== "" &&
    f.caption.trim() !== "";

  const canUpload = files.length > 0 && files.every(isComplete);
  const listbox = useListbox({
    options: filteredSites,
    open: current?.siteDropdownOpen ?? false,
    onOpen: () => updateField('siteDropdownOpen', true),
    onClose: () => updateField('siteDropdownOpen', false),
    onPick: (site) => {
      pendingFocusRef.current = 'clear';
      updateField('site', site);
      updateField('siteSearch', '');
      updateField('siteDropdownOpen', false);
    },
  });

  const activeSiteId = listbox.inputProps['aria-activedescendant'];
  useEffect(() => {
    if (activeSiteId) document.getElementById(activeSiteId)?.scrollIntoView?.({ block: 'nearest' });
  }, [activeSiteId]);
  // Move focus only after a site pick, a clear or an added photo. Next, Previous and Remove
  // change the current photo too, and must keep focus on their own control.
  useEffect(() => {
    const target = pendingFocusRef.current;
    if (!target) return;
    pendingFocusRef.current = null;
    if (target === 'clear') clearSiteRef.current?.focus();
    else siteInputRef.current?.focus();
  });

  return (
    <>
      {open === undefined && <button
        onClick={handleOpen}
        className="fixed bottom-8 right-8 z-50 flex items-center gap-2 px-5 py-3.5 classic-action-gradient hover:from-brand-deep hover:to-brand-primary text-white text-sm font-semibold rounded-full shadow-lg transition-all hover:-translate-y-0.5"
      >
        <Upload size={16} />
        Upload Images
      </button>}

      {/* Modal */}
      {isOpen && (
        <dialog
          ref={dialogRef}
          aria-modal="true"
          aria-labelledby={`${fieldId}-title`}
          onCancel={(event) => { event.preventDefault(); handleClose(); }}
          onClose={handleNativeClose}
          className="fixed inset-0 m-0 h-full max-h-none w-full max-w-none border-0 bg-transparent p-4 backdrop:bg-brand-deep/60 backdrop:backdrop-blur-md open:flex items-center justify-center"
          onClick={(e) => e.target === e.currentTarget && handleClose()}
        >
          <div className="classic-surface bg-white rounded-2xl w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">

            {/* Header */}
            <div className="classic-header-gradient px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 sm:w-10 sm:h-10 bg-white/20 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Upload className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
                </div>
                <div>
                  <h2 id={`${fieldId}-title`} className="text-lg sm:text-xl font-bold text-white">Upload Site Images</h2>
                  <p className="text-xs sm:text-sm text-text-on-brand">
                    {files.length === 0
                      ? "Select images to upload"
                      : `${files.length} image${files.length !== 1 ? "s" : ""} selected · ${files.filter(isComplete).length} complete`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close photo upload"
                disabled={isSubmitting}
                onClick={handleClose}
                className="text-white hover:text-white transition-colors p-1 focus-visible:outline-white"
              >
                <X className="w-5 h-5 sm:w-6 sm:h-6" />
              </button>
            </div>

            {/* Body - scrollable */}
            <div className="p-4 space-y-3 overflow-y-auto">

              {/* Drop zone */}
              {files.length === 0 && (
                <button
                  type="button"
                  className={`w-full border-2 border-dashed rounded-2xl p-8 sm:p-12 text-center cursor-pointer transition-colors ${
                    dragging
                      ? "border-brand-primary bg-page-cream"
                      : "border-border-soft bg-page-cream hover:border-brand-primary"
                  }`}
                  onDrop={handleDrop}
                  onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
                  onDragLeave={() => setDragging(false)}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon
                    size={32}
                    className={`mx-auto mb-3 ${dragging ? "text-brand-primary" : "text-brand-sage"}`}
                  />
                  <span className="block text-sm text-text-muted">
                    Drop images here or{" "}
                    <span className="text-brand-primary font-semibold underline underline-offset-2">
                      browse files
                    </span>
                  </span>
                  <span className="block text-xs text-text-muted mt-1">{PHOTO_TYPE_HINT}</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept={PHOTO_UPLOAD_TYPES.join(',')}
                multiple
                className="hidden"
                onChange={(event) => { addFiles(event.target.files); event.target.value = ''; }}
              />

              {/* Per-image editor */}
              {files.length > 0 && current && (
                <div className="flex flex-col gap-3">

                  {/* Nav bar */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))}
                        aria-disabled={currentIndex === 0}
                        aria-label="Previous upload photo"
                        className="w-7 h-7 flex items-center justify-center rounded-lg border-2 border-border-soft text-brand-deep aria-[disabled=false]:hover:bg-border-soft aria-disabled:text-brand-deep/30 transition-colors"
                      >
                        <ChevronLeft size={14} />
                      </button>
                      <span className="text-xs font-bold uppercase tracking-wide text-brand-deep">
                        Image {currentIndex + 1} of {files.length}
                      </span>
                      <button
                        type="button"
                        onClick={() => setCurrentIndex((index) => Math.min(files.length - 1, index + 1))}
                        aria-disabled={currentIndex === files.length - 1}
                        aria-label="Next upload photo"
                        className="w-7 h-7 flex items-center justify-center rounded-lg border-2 border-border-soft text-brand-deep aria-[disabled=false]:hover:bg-border-soft aria-disabled:text-brand-deep/30 transition-colors"
                      >
                        <ChevronRight size={14} />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Add more photos"
                        onClick={() => fileInputRef.current?.click()}
                        className="w-7 h-7 flex items-center justify-center rounded-lg border-2 border-border-soft text-brand-deep hover:bg-border-soft hover:border-brand-primary hover:text-brand-primary transition-colors text-base font-medium"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        aria-label="Remove photo"
                        onClick={removeCurrentFile}
                        className="w-7 h-7 flex items-center justify-center rounded-lg border-2 border-border-soft text-brand-deep hover:text-error hover:border-error hover:bg-error-surface transition-colors"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Preview + fields - stacks on mobile, side by side on desktop */}
                  <div className="flex flex-col lg:flex-row gap-4">

                    {/* Image preview */}
                    <div className="w-full lg:w-96 flex-shrink-0">
                      {/* eslint-disable-next-line @next/next/no-img-element -- local blob: preview URL from URL.createObjectURL, not served via next/image */}
                      <img
                        src={current.preview}
                        alt={current.file.name}
                        className="w-full object-cover rounded-2xl border-2 border-border-soft"
                        style={{ maxHeight: '360px' }}
                      />
                    </div>

                    {/* Metadata fields */}
                    <div className="flex-1 min-w-0 bg-page-cream rounded-2xl border-2 border-border-soft p-4 flex flex-col gap-2.5">

                      {/* Site selector */}
                      <div>
                        <label htmlFor={current.site ? undefined : `${fieldId}-site`} className="block text-xs font-semibold uppercase tracking-wide text-text-muted mb-1">
                          Site <span className="text-error">*</span>
                        </label>
                        {current.site ? (
                          <div className="flex items-center justify-between w-full px-3 py-2 text-sm border-2 border-brand-primary rounded-xl bg-white text-brand-deep">
                            <span className="font-medium">{current.site.name}</span>
                            <button
                              ref={clearSiteRef}
                              type="button"
                              aria-label="Clear site"
                              onClick={() => { pendingFocusRef.current = 'site'; updateField("site", null); updateField("siteSearch", ""); }}
                              className="text-text-muted hover:text-brand-deep transition-colors ml-2 flex-shrink-0"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ) : (
                          <div data-testid="upload-modal" className="relative">
                            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                            <input
                              ref={siteInputRef}
                              id={`${fieldId}-site`}
                              required
                              {...listbox.inputProps}
                              className="w-full pl-8 pr-3 py-2 text-sm border-2 border-input-border-strong rounded-xl bg-white classic-field-focus focus:border-brand-primary transition-colors placeholder:text-text-muted text-text-primary"
                              placeholder="Search by site name or county..."
                              value={current.siteSearch}
                              onChange={(e) => {
                                listbox.resetActive();
                                updateField("siteSearch", e.target.value);
                                updateField("siteDropdownOpen", true);
                              }}
                              onFocus={() => updateField("siteDropdownOpen", true)}
                              onBlur={() => { updateField('siteDropdownOpen', false); listbox.resetActive(); }}
                            />
                            {current.siteDropdownOpen && (
                              <div {...listbox.listProps} aria-label="Matching sites" className="absolute top-full mt-1 left-0 right-0 bg-white border-2 border-border-soft rounded-xl shadow-lg z-10 max-h-36 overflow-y-auto">
                                {filteredSites.length === 0 ? (
                                  <p role="status" className="text-xs text-text-muted text-center py-3">No sites found</p>
                                ) : (
                                  filteredSites.map((site, index) => (
                                    <div
                                      key={site.id}
                                      {...listbox.optionProps(index)}
                                      className="px-3 py-2 cursor-pointer hover:bg-page-cream aria-selected:bg-border-soft aria-selected:outline aria-selected:outline-2 aria-selected:-outline-offset-2 aria-selected:outline-brand-primary transition-colors"
                                    >
                                      <p className="text-sm font-medium text-brand-deep">{site.name}</p>
                                      {site.county && <p className="text-xs text-text-muted">{site.county}</p>}
                                    </div>
                                  ))
                                )}
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Date + Photographer - stacks on mobile */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label htmlFor={`${fieldId}-date`} className="block text-xs font-semibold uppercase tracking-wide text-text-muted mb-1">
                            Date of Visit <span className="text-error">*</span>
                          </label>
                          <input
                            id={`${fieldId}-date`}
                            required
                            type="date"
                            value={current.date}
                            max={today}
                            onChange={(e) => updateField("date", e.target.value)}
                            className="w-full px-3 py-2 text-sm border-2 border-input-border-strong rounded-xl bg-white classic-field-focus focus:border-brand-primary transition-colors text-text-primary"
                          />
                        </div>
                        <div>
                          <label htmlFor={`${fieldId}-photographer`} className="block text-xs font-semibold uppercase tracking-wide text-text-muted mb-1">
                            Photographer <span className="text-error">*</span>{" "}
                            <span className={`normal-case font-normal ${current.who.replace(/\s/g, "").length >= 25 ? "text-error" : "text-text-muted"}`}>
                              ({current.who.replace(/\s/g, "").length}/25)
                            </span>
                          </label>
                          <input
                            id={`${fieldId}-photographer`}
                            required
                            type="text"
                            placeholder="Owner of Digital File"
                            value={current.who}
                            onChange={(e) => {
                              const val = e.target.value;
                              if (val.replace(/\s/g, "").length <= 25) updateField("who", val);
                            }}
                            className={`w-full px-3 py-2 text-sm border-2 rounded-xl bg-white focus:outline-none focus:ring-2 transition-colors placeholder:text-text-muted text-text-primary ${
                              current.who.replace(/\s/g, "").length >= 25
                                ? "border-error focus:ring-error focus:border-error"
                                : "border-input-border-strong focus:ring-brand-primary focus:border-brand-primary"
                            }`}
                          />
                          {current.who.replace(/\s/g, "").length >= 25 && (
                            <p className="text-xs text-error mt-1">Character limit reached</p>
                          )}
                        </div>
                      </div>

                      {/* Identifier */}
                      <div>
                        <label htmlFor={`${fieldId}-identifier`} className="block text-xs font-semibold uppercase tracking-wide text-text-muted mb-1">
                          Identifier <span className="text-error">*</span>{" "}
                          <span className={`normal-case font-normal ${current.identifier.replace(/\s/g, "").length >= 20 ? "text-error" : "text-text-muted"}`}>
                            ({current.identifier.replace(/\s/g, "").length}/20)
                          </span>
                        </label>
                        <input
                          id={`${fieldId}-identifier`}
                          required
                          type="text"
                          placeholder="Short Description"
                          value={current.identifier}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val.replace(/\s/g, "").length <= 20) updateField("identifier", val);
                          }}
                          className={`w-full px-3 py-2 text-sm border-2 rounded-xl bg-white focus:outline-none focus:ring-2 transition-colors placeholder:text-text-muted text-text-primary ${
                            current.identifier.replace(/\s/g, "").length >= 20
                              ? "border-error focus:ring-error focus:border-error"
                              : "border-input-border-strong focus:ring-brand-primary focus:border-brand-primary"
                          }`}
                        />
                        {current.identifier.replace(/\s/g, "").length >= 20 && (
                          <p className="text-xs text-error mt-1">Character limit reached</p>
                        )}
                      </div>

                      {/* Caption */}
                      <div className="flex-1 flex flex-col">
                        <label htmlFor={`${fieldId}-caption`} className="block text-xs font-semibold uppercase tracking-wide text-text-muted mb-1">
                          Caption <span className="text-error">*</span>
                        </label>
                        <textarea
                          id={`${fieldId}-caption`}
                          required
                          placeholder="Longer Description. What is it, why is it important?"
                          rows={3}
                          value={current.caption}
                          onChange={(e) => updateField("caption", e.target.value)}
                          className="flex-1 w-full px-3 py-2 text-sm border-2 border-input-border-strong rounded-xl bg-white classic-field-focus focus:border-brand-primary transition-colors placeholder:text-text-muted text-text-primary resize-none"
                        />
                      </div>

                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="border-t-2 border-border-soft px-4 sm:px-6 py-4 flex-shrink-0">
              {uploadError && (
                <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-error-surface rounded-xl">
                  <AlertCircle className="w-4 h-4 text-error flex-shrink-0" />
                  <p role="alert" className="text-sm text-error">{uploadError}</p>
                </div>
              )}
              {currentIndex < files.length - 1 && <button type="button" disabled={isSubmitting} onClick={carryForward} className="mb-3 w-full rounded-xl border border-brand-primary px-4 py-3 text-sm font-semibold text-brand-deep">Copy site, date and photographer to remaining photos</button>}
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-text-muted shrink-0">
                  {files.length > 0 ? (
                    <><strong className="text-brand-deep">{files.filter(isComplete).length} / {files.length}</strong> complete</>
                  ) : (
                    "No files selected"
                  )}
                </p>
                <div className="flex items-center gap-2 sm:gap-3">
                  <button
                    onClick={handleClose}
                    className="px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl border-2 border-border-soft text-text-muted hover:bg-page-cream font-medium transition-colors text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    data-testid="upload-submit-btn"
                    onClick={handleUpload}
                    disabled={!canUpload || isSubmitting}
                    className="flex items-center gap-2 px-4 sm:px-6 py-2 sm:py-2.5 classic-action-gradient hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold rounded-xl transition-all"
                  >
                    <Upload size={14} />
                    {isSubmitting ? "Uploading..." : "Upload"}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </dialog>
      )}
    </>
  );
}

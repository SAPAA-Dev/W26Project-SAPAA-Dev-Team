"use client";

import { useState, useEffect, useMemo } from "react";
import { X, MapPin, Save, Pencil, Search, Eye, EyeOff } from "lucide-react";
import { County, ProtectedAreaChoice } from "@/utils/supabase/sites";
import { MAX_SITE_NAME_LENGTH } from "@/lib/sites/name";
import ProtectedAreaField from "./ProtectedAreaField";

interface EditSiteModalProps {
  visible: boolean;
  site: { id: number; namesite: string; ab_county: number | null; is_active: boolean; protected_area_id?: number | null } | null;
  counties: County[];
  protectedAreas: ProtectedAreaChoice[];
  onClose: () => void;
  onSave: (data: { id: number; namesite: string; ab_county: number | null; is_active: boolean; protected_area_id: number | null }) => void;
  saving: boolean;
}

export default function EditSiteModal({
  visible,
  site,
  counties,
  protectedAreas,
  onClose,
  onSave,
  saving,
}: EditSiteModalProps) {
  const [namesite, setNamesite] = useState("");
  const [selectedCounty, setSelectedCounty] = useState<County | null>(null);
  const [countySearch, setCountySearch] = useState("");
  const [countyDropdownOpen, setCountyDropdownOpen] = useState(false);
  const [protectedAreaId, setProtectedAreaId] = useState<number | null>(null);
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (site) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- re-seeds the edit form whenever the target site or county list changes
      setNamesite(site.namesite);
      const match = counties.find((c) => c.id === site.ab_county) ?? null;
      setSelectedCounty(match);
      setCountySearch("");
      setCountyDropdownOpen(false);
      setProtectedAreaId(site.protected_area_id ?? null);
      setIsActive(site.is_active);
    }
  }, [site, counties]);

  const filteredCounties = useMemo(() => {
    const lower = countySearch.toLowerCase();
    return counties.filter((c) => c.county.toLowerCase().includes(lower));
  }, [counties, countySearch]);

  const handleSave = () => {
    if (!namesite.trim()) {
      alert("Site name is required.");
      return;
    }
    if (!site) return;
    onSave({
      id: site.id,
      namesite: namesite.trim(),
      ab_county: selectedCounty?.id ?? null,
      is_active: isActive,
      protected_area_id: protectedAreaId,
    });
  };

  if (!visible || !site) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div data-testid="edit-site-modal" className="bg-white rounded-2xl shadow-2xl w-[500px] max-w-[95vw] max-h-[90vh] overflow-y-auto border-2 border-border-soft animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="classic-header-gradient text-white px-6 py-5">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Pencil className="w-6 h-6" />
              Edit Site
            </h2>
            <button
              onClick={onClose}
              disabled={saving}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Site Name */}
          <div>
            <label className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <Pencil className="w-4 h-4 text-brand-primary" />
              Site Name
            </label>
            <input
              data-testid="edit-site-name-input"
              type="text"
              maxLength={MAX_SITE_NAME_LENGTH}
              className="w-full px-4 py-3 bg-page-cream border-2 border-brand-sage rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary transition-all"
              placeholder="Enter site name"
              value={namesite}
              onChange={(e) => setNamesite(e.target.value)}
              disabled={saving}
            />
          </div>

          {/* County - searchable dropdown */}
          <div>
            <label className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-brand-primary" />
              County
            </label>
            {selectedCounty ? (
              <div className="flex items-center justify-between w-full px-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 text-gray-700">
                <span>{selectedCounty.county}</span>
                <button
                  data-testid="edit-site-county-clear"
                  onClick={() => {
                    setSelectedCounty(null);
                    setCountySearch("");
                  }}
                  disabled={saving}
                  className="text-gray-400 hover:text-gray-700 transition-colors ml-2 flex-shrink-0"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className="relative">
                <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
                <input
                  data-testid="edit-site-county-search"
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-gray-50 focus:outline-none focus:border-brand-primary focus:bg-white transition-colors placeholder:text-gray-300 text-gray-700"
                  placeholder="Search by county..."
                  value={countySearch}
                  onChange={(e) => {
                    setCountySearch(e.target.value);
                    setCountyDropdownOpen(true);
                  }}
                  onFocus={() => setCountyDropdownOpen(true)}
                  onBlur={() => setTimeout(() => setCountyDropdownOpen(false), 150)}
                  disabled={saving}
                />
                {countyDropdownOpen && (
                  <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-40 overflow-y-auto">
                    {filteredCounties.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-3">No counties found</p>
                    ) : (
                      filteredCounties.map((c) => (
                        <div
                          key={c.id}
                          className="px-3 py-2 cursor-pointer hover:bg-green-50 transition-colors"
                          onMouseDown={() => {
                            setSelectedCounty(c);
                            setCountySearch("");
                            setCountyDropdownOpen(false);
                          }}
                        >
                          <p className="text-sm font-medium text-gray-800">{c.county}</p>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          <ProtectedAreaField
            areas={protectedAreas}
            selectedId={protectedAreaId}
            onChange={setProtectedAreaId}
            disabled={saving}
            testIdPrefix="edit-site-protected-area"
          />

          {/* Site Visibility Toggle */}
          <div>
            <label className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              {isActive ? <Eye className="w-4 h-4 text-brand-primary" /> : <EyeOff className="w-4 h-4 text-gray-400" />}
              Site Visibility
            </label>
            <div className="flex items-center justify-between px-4 py-3 bg-page-cream border-2 border-brand-sage rounded-xl">
              <div>
                <p className={`text-sm font-medium ${isActive ? 'text-brand-deep' : 'text-gray-500'}`}>
                  {isActive ? 'Active' : 'Inactive'}
                </p>
                <p className="text-xs text-text-muted">
                  {isActive ? 'Visible to all users' : 'Hidden from users'}
                </p>
              </div>
              <button
                data-testid="edit-site-active-toggle"
                type="button"
                role="switch"
                aria-checked={isActive}
                onClick={() => setIsActive(!isActive)}
                disabled={saving}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out classic-field-focus focus:ring-offset-2 disabled:opacity-50 ${
                  isActive ? 'bg-brand-primary' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-sm ring-0 transition-transform duration-200 ease-in-out ${
                    isActive ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex items-center justify-end gap-3">
          <button
            className="px-6 py-3 bg-border-soft text-brand-deep rounded-xl font-semibold hover:bg-neutral-hover transition-all"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            data-testid="edit-site-save-button"
            className="px-6 py-3 classic-action-gradient text-white rounded-xl font-semibold hover:shadow-lg transition-all flex items-center gap-2 disabled:opacity-50"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Save Changes
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

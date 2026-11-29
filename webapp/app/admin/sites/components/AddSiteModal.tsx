"use client";

import { useEffect, useRef, useState } from "react";
import { X, MapPin, Plus, Pencil, AlertTriangle } from "lucide-react";
import {
  County,
  ProtectedAreaChoice,
  SiteSuggestion,
  findSitesWithName,
  getSiteSuggestions,
} from "@/utils/supabase/sites";
import ProtectedAreaField from "./ProtectedAreaField";
import { useListbox } from "@/hooks/useListbox";
import { MAX_SITE_NAME_LENGTH } from "@/lib/sites/name";

const MAX_SHOWN_SUGGESTIONS = 8;

interface AddSiteModalProps {
  visible: boolean;
  counties: County[];
  protectedAreas: ProtectedAreaChoice[];
  onClose: () => void;
  onSave: (data: { namesite: string; ab_county: number | null; protected_area_id: number | null }) => Promise<boolean>;
  saving: boolean;
}

export default function AddSiteModal({
  visible,
  counties,
  protectedAreas,
  onClose,
  onSave,
  saving,
}: AddSiteModalProps) {
  const [namesite, setNamesite] = useState("");
  const [countyId, setCountyId] = useState("");
  const [protectedAreaId, setProtectedAreaId] = useState<number | null>(null);
  const [nameMissing, setNameMissing] = useState(false);
  const [duplicateNames, setDuplicateNames] = useState<string[]>([]);
  const duplicateCheck = useRef<Promise<string[]> | null>(null);
  const [suggestions, setSuggestions] = useState<SiteSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    if (!visible) return;
    getSiteSuggestions()
      .then(setSuggestions)
      .catch(() => setSuggestions([]));
  }, [visible]);

  const typedName = namesite.trim().toLowerCase();
  const matchingSuggestions = typedName
    ? suggestions
        .filter((suggestion) => suggestion.name.toLowerCase().includes(typedName))
        .slice(0, MAX_SHOWN_SUGGESTIONS)
    : [];
  const listbox = useListbox({
    options: matchingSuggestions,
    open: showSuggestions && matchingSuggestions.length > 0,
    onOpen: () => setShowSuggestions(true),
    onClose: () => setShowSuggestions(false),
    onPick: (suggestion) => chooseSuggestion(suggestion.name),
  });

  if (!visible) return null;

  const clearDuplicateWarning = () => {
    duplicateCheck.current = null;
    setDuplicateNames([]);
  };

  const resetForm = () => {
    setNamesite("");
    setCountyId("");
    setProtectedAreaId(null);
    setNameMissing(false);
    clearDuplicateWarning();
    setShowSuggestions(false);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const checkForDuplicates = async (name: string = namesite) => {
    // The warning only helps the admin. If the check fails, the database still refuses an exact duplicate.
    const check = findSitesWithName(name).catch(() => []);
    duplicateCheck.current = check;
    const matches = await check;
    if (duplicateCheck.current === check) setDuplicateNames(matches);
  };

  const handleSave = async () => {
    if (!namesite.trim()) {
      setNameMissing(true);
      return;
    }
    const saved = await onSave({
      namesite: namesite.trim(),
      ab_county: countyId ? Number(countyId) : null,
      protected_area_id: protectedAreaId,
    });
    if (saved) resetForm();
  };

  const chooseSuggestion = (name: string) => {
    setNamesite(name);
    setNameMissing(false);
    setShowSuggestions(false);
    clearDuplicateWarning();
    checkForDuplicates(name);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div data-testid="add-site-modal" className="bg-white rounded-2xl shadow-2xl w-[500px] max-w-[95vw] max-h-[90vh] overflow-y-auto border-2 border-border-soft animate-in fade-in zoom-in duration-200">
        <div className="classic-header-gradient text-white px-6 py-5">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Plus className="w-6 h-6" />
              Add Site
            </h2>
            <button
              onClick={handleClose}
              disabled={saving}
              aria-label="Close"
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <label htmlFor="add-site-name" className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <Pencil className="w-4 h-4 text-brand-primary" />
              Site Name <span className="text-red-600">*</span>
            </label>
            <div className="relative">
              <input
                id="add-site-name"
                data-testid="add-site-name-input"
                {...listbox.inputProps}
                type="text"
                maxLength={MAX_SITE_NAME_LENGTH}
                autoComplete="off"
                aria-invalid={nameMissing}
                className={`w-full px-4 py-3 bg-page-cream border-2 rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus transition-all ${
                  nameMissing ? "border-red-500" : "border-brand-sage"
                }`}
                placeholder="Enter site name"
                value={namesite}
                onChange={(e) => {
                  setNamesite(e.target.value);
                  setNameMissing(false);
                  clearDuplicateWarning();
                  setShowSuggestions(true);
                  listbox.resetActive();
                }}
                onBlur={() => {
                  setShowSuggestions(false);
                  checkForDuplicates();
                }}
                disabled={saving}
              />
              {showSuggestions && matchingSuggestions.length > 0 && (
                <ul
                  {...listbox.listProps}
                  aria-label="Suggestions from the SAPAA map"
                  data-testid="add-site-suggestions"
                  className="absolute top-full mt-1 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-60 overflow-y-auto"
                >
                  <li role="presentation" className="px-3 pt-2 pb-1 text-xs text-text-muted">Suggestions from the SAPAA map</li>
                  {matchingSuggestions.map((suggestion, index) => (
                    <li
                      key={suggestion.name}
                      {...listbox.optionProps(index)}
                      className="w-full text-left px-3 py-2 cursor-pointer hover:bg-green-50 aria-selected:bg-green-50 transition-colors"
                    >
                      <span className="text-sm font-medium text-gray-800">{suggestion.name}</span>
                      <span className="ml-2 text-xs text-text-muted">{suggestion.category}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            {nameMissing && (
              <p className="mt-1 text-sm text-red-600">Site name is required.</p>
            )}
            {duplicateNames.length > 0 && (
              <div data-testid="add-site-duplicate-warning" className="mt-2 flex items-start gap-2 rounded-xl border-2 border-yellow-300 bg-yellow-50 px-3 py-2 text-sm text-yellow-900">
                <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>
                  A site named &quot;{duplicateNames.join('", "')}&quot; already exists. Check that this is not a duplicate before you save.
                </span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="add-site-county" className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-brand-primary" />
              County
            </label>
            <select
              id="add-site-county"
              data-testid="add-site-county-select"
              className="w-full px-4 py-3 bg-page-cream border-2 border-brand-sage rounded-xl text-text-primary classic-field-focus transition-all"
              value={countyId}
              onChange={(e) => setCountyId(e.target.value)}
              disabled={saving}
            >
              <option value="">No county</option>
              {counties.map((county) => (
                <option key={county.id} value={county.id}>
                  {county.county}
                </option>
              ))}
            </select>
          </div>

          <ProtectedAreaField
            areas={protectedAreas}
            selectedId={protectedAreaId}
            onChange={setProtectedAreaId}
            disabled={saving}
            testIdPrefix="add-site-protected-area"
          />
        </div>

        <div className="px-6 pb-6 flex items-center justify-end gap-3">
          <button
            className="px-6 py-3 bg-border-soft text-brand-deep rounded-xl font-semibold hover:bg-neutral-hover transition-all"
            onClick={handleClose}
            disabled={saving}
          >
            Cancel
          </button>
          <button
            data-testid="add-site-save-button"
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
                <Plus className="w-4 h-4" />
                Add Site
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

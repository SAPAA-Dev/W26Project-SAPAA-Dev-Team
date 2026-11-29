"use client";

import { useState, useEffect, useId } from "react";
import { User } from "../../../../utils/admin-actions";
import { X, Mail, Lock, Shield, Trash2, Save, Eye, EyeOff } from "lucide-react";
import { ACCOUNT_DELETE_WARNING } from "@/lib/accountDeletion";

export type AccountFormData = { email: string; password?: string; role: string; authenticated?: boolean; accessRejected?: boolean };

const edmontonTime = (value: string) =>
  new Date(value).toLocaleString("en-CA", { timeZone: "America/Edmonton", dateStyle: "medium", timeStyle: "short" });

export default function AccountDetailsModal({
  visible,
  user,
  onClose,
  onSave,
  onDelete,
  ownAccount = false,
}: {
  visible: boolean;
  user: User | null;
  onClose: () => void;
  onSave: (data: AccountFormData) => void;
  onDelete?: (id: string) => void;
  ownAccount?: boolean;
}) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("steward");
  const [authenticated, setAuthenticated] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const passwordId = useId();

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- resets the form fields whenever the selected user changes
      setEmail(user.email);
      setRole(user.role);
      setAuthenticated(user.authenticated);
      setRejected(!user.authenticated && user.accessRejected === true);
    } else {
      setEmail("");
      setRole("steward");
      setAuthenticated(false);
      setRejected(false);
    }
    setPassword("");
    setConfirmPassword("");
  }, [user]);

  const handleSaveClick = () => {
    if (!email.trim()) {
      alert("Email is required.");
      return;
    }

    if (password && password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    if ((!user || password) && password.length < 6) {
      alert("Password must be at least 6 characters.");
      return;
    }
    if (!user && !password.trim()) {
      alert("Password must include a non-whitespace character.");
      return;
    }

    const payload: AccountFormData = { email, role, authenticated, accessRejected: rejected };
    if (password) payload.password = password;

    onSave(payload);
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-[500px] max-w-[95vw] border-2 border-border-soft overflow-hidden animate-in fade-in zoom-in duration-200">
        {/* Header */}
        <div className="classic-header-gradient text-white px-6 py-5">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <Shield className="w-6 h-6" />
              {user ? "Edit User Account" : "Add New User"}
            </h2>
            <button
              onClick={onClose}
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {/* Email Field */}
          <div>
            <label className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <Mail className="w-4 h-4 text-brand-primary" />
              Email Address
            </label>
            <input
              type="email"
              className="w-full px-4 py-3 bg-page-cream border-2 border-input-border-strong rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary transition-all"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          {/* Role Selection */}
          <div>
            <label className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <Shield className="w-4 h-4 text-brand-primary" />
              User Role
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                aria-pressed={role === "steward"}
                onClick={() => setRole("steward")}
                className={`px-4 py-3 rounded-xl font-semibold transition-all border-2 ${
                  role === "steward"
                    ? "choice-selected"
                    : "bg-white text-brand-deep border-input-border-strong hover:border-brand-primary"
                }`}
              >
                Steward
              </button>
              <button
                type="button"
                aria-pressed={role === "admin"}
                onClick={() => setRole("admin")}
                className={`px-4 py-3 rounded-xl font-semibold transition-all border-2 ${
                  role === "admin"
                    ? "choice-selected"
                    : "bg-white text-brand-deep border-input-border-strong hover:border-brand-primary"
                }`}
              >
                Admin
              </button>
            </div>
          </div>

          {/* Approval Status */}
          {user && (
            <div>
              <label className="block text-sm font-semibold text-brand-deep mb-3 flex items-center gap-2">
                <Shield className="w-4 h-4 text-brand-primary" />
                Approval Status
              </label>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  aria-pressed={authenticated}
                  onClick={() => { setAuthenticated(true); setRejected(false); }}
                  className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all border-2 ${
                    authenticated
                      ? 'choice-selected'
                      : 'bg-white text-brand-deep border-input-border-strong hover:border-brand-primary'
                  }`}
                >
                  ✓ Approved
                </button>
                <button
                  type="button"
                  aria-pressed={!authenticated && !rejected}
                  disabled={ownAccount}
                  onClick={() => { setAuthenticated(false); setRejected(false); }}
                  className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all border-2 disabled:opacity-50 ${
                    !authenticated && !rejected
                      ? 'choice-selected'
                      : 'bg-white text-brand-deep border-input-border-strong hover:border-brand-primary'
                  }`}
                >
                  ⏳ Pending
                </button>
                <button
                  type="button"
                  aria-pressed={rejected}
                  disabled={ownAccount}
                  onClick={() => { setAuthenticated(false); setRejected(true); }}
                  className={`flex-1 px-4 py-3 rounded-xl font-semibold transition-all border-2 disabled:opacity-50 ${
                    rejected
                      ? 'bg-error text-white border-error shadow-md'
                      : 'bg-white text-brand-deep border-input-border-strong hover:border-error'
                  }`}
                >
                  ✕ Rejected
                </button>
              </div>
              {ownAccount && <p className="mt-2 text-sm text-text-muted">You cannot remove approval from your own account.</p>}
            </div>
          )}

          {user?.request && (
            <section aria-labelledby="request-heading" className="rounded-xl border-2 border-border-soft bg-page-cream p-4">
              <h3 id="request-heading" className="text-sm font-semibold text-brand-deep mb-2">Access request</h3>
              <dl className="space-y-1 text-sm text-text-primary">
                <div><dt className="inline font-semibold">Full name: </dt><dd className="inline">{user.request.fullName}</dd></div>
                <div><dt className="inline font-semibold">Email: </dt><dd className="inline">{user.request.email}</dd></div>
                {user.request.phone && <div><dt className="inline font-semibold">Phone: </dt><dd className="inline">{user.request.phone}</dd></div>}
                <div><dt className="inline font-semibold">Reason for access: </dt><dd className="inline">{user.request.reason}</dd></div>
                {user.request.otherDetails && <div><dt className="inline font-semibold">Other details: </dt><dd className="inline break-words">{user.request.otherDetails}</dd></div>}
                <div><dt className="inline font-semibold">Requested: </dt><dd className="inline">{edmontonTime(user.request.createdAt)}</dd></div>
                <div><dt className="inline font-semibold">Terms accepted (version {user.request.termsVersion}): </dt><dd className="inline">{edmontonTime(user.request.acceptedAt)}</dd></div>
                <div>
                  <dt className="inline font-semibold">Decision: </dt>
                  <dd className="inline">
                    {user.request.status === "pending"
                      ? "Waiting for a decision"
                      : `${user.request.status === "approved" ? "Approved" : "Rejected"}${user.request.decidedBy ? ` by ${user.request.decidedBy}` : ""}${user.request.decidedAt ? ` on ${edmontonTime(user.request.decidedAt)}` : ""}`}
                  </dd>
                </div>
              </dl>
              {user.request.terms && (
                <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-text-primary">
                  <li>{user.request.terms[0]}</li>
                  <li>{user.request.terms[1]}</li>
                </ol>
              )}
            </section>
          )}

          {/* Password Field */}
          <div>
            <label htmlFor={passwordId} className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-primary" />
              Password <span className="text-text-muted text-xs font-normal">{user ? "(leave blank to keep existing)" : "(at least 6 characters)"}</span>
            </label>
            <div className="relative">
              <input
                id={passwordId}
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                minLength={6}
                required={!user}
                className="w-full px-4 py-3 pr-12 bg-page-cream border-2 border-input-border-strong rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary transition-all"
                placeholder={user ? "Leave blank to keep current" : "Enter password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-brand-primary transition-colors"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Confirm Password Field */}
          <div>
            <label className="block text-sm font-semibold text-brand-deep mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4 text-brand-primary" />
              Confirm Password
            </label>
            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                autoComplete="new-password"
                className="w-full px-4 py-3 pr-12 bg-page-cream border-2 border-input-border-strong rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary transition-all"
                placeholder="Confirm password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? "Hide confirmed password" : "Show confirmed password"}
                aria-pressed={showConfirmPassword}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-brand-primary transition-colors"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-6 flex items-center justify-between gap-3">
          <div className="flex gap-3">
            <button
              className="px-6 py-3 bg-border-soft text-brand-deep rounded-xl font-semibold hover:bg-neutral-hover transition-all"
              onClick={onClose}
            >
              Cancel
            </button>

            {user && onDelete && (
              <button
                className="px-6 py-3 bg-red-600 text-white rounded-xl font-semibold hover:bg-red-700 transition-all flex items-center gap-2"
                onClick={() => {
                  if (confirm(`Delete ${user.email}?\n\n${ACCOUNT_DELETE_WARNING}`)) {
                    onDelete(user.id);
                  }
                }}
              >
                <Trash2 className="w-4 h-4" />
                Delete
              </button>
            )}
          </div>

          <button
            className="px-6 py-3 classic-action-gradient text-white rounded-xl font-semibold hover:shadow-lg transition-all flex items-center gap-2"
            onClick={handleSaveClick}
          >
            <Save className="w-4 h-4" />
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
}

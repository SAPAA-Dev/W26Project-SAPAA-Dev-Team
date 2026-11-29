"use client";

import { useState, useEffect } from "react";
import { getAllUsers, addUser, updateUser, deleteUser, User } from "../../../utils/admin-actions";
import AccountDetailsModal, { AccountFormData } from "./components/AccountDetailsModal";
import { ArrowLeft, Search, UserPlus, Users, Filter, Shield, ChevronDown, Clock, CheckCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { takeBackDestination } from '@/lib/navigationStack';
import { useAuth } from '@/hooks/useAuth';
import AdminNavBar from "../../admin/AdminNavBar";
import ProtectedRoute from "../../../components/ProtectedRoute";
import Image from 'next/image';

function accountStatus(user: User): "pending" | "approved" | "rejected" {
  if (user.authenticated) return "approved";
  return user.accessRejected ? "rejected" : "pending";
}

export default function AccountManagementPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editUser, setEditUser] = useState<User | null>(null);
  const [statusFilter, setStatusFilter] = useState<"pending" | "approved" | "rejected" | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<"steward" | "admin" | null>(null);
  const [sortOrder, setSortOrder] = useState<"emailAsc" | "emailDesc" | null>(null);
  const [sortModalVisible, setSortModalVisible] = useState(false);
  const [loading, setLoading] = useState(true);

  const router = useRouter();
  const currentUser = useAuth()?.user ?? null;

  const loadUsers = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      setUsers(await getAllUsers());
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Accounts could not load. Try again.");
    }
    setLoading(false);
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial fetch on mount; loadUsers sets the loading flag before awaiting
    loadUsers();
  }, []);

  // Filter
  const displayedUsers = users.filter((u) =>
    u.email.toLowerCase().includes(searchQuery.toLowerCase()) &&
    (statusFilter === null || accountStatus(u) === statusFilter) &&
    (roleFilter === null || u.role === roleFilter)
  );

  // Sorting
  if (sortOrder === "emailAsc") {
    displayedUsers.sort((a, b) => a.email.localeCompare(b.email));
  } else if (sortOrder === "emailDesc") {
    displayedUsers.sort((a, b) => b.email.localeCompare(a.email));
  }

  const handleAddUser = async (data: AccountFormData) => {
    const result = await addUser(data as Parameters<typeof addUser>[0]);
    if (!result.success) return alert(result.error || "Failed to add user");
    if ("emailDispatchWarning" in result && result.emailDispatchWarning) {
      alert(`The account was added. ${result.emailDispatchWarning}`);
    } else if ("emailError" in result && result.emailError) {
      alert(`The account was added, but the verification email was not sent: ${result.emailError}`);
    }

    setAddModalVisible(false);
    loadUsers();
  };

  const handleUpdateUser = async (data: AccountFormData) => {
    if (!editUser) return;

    const payload = {
      id: editUser.id,
      email: data.email,
      role: data.role,
      authenticated: data.authenticated ?? editUser.authenticated,
      accessRejected: data.accessRejected ?? false,
      ...(data.password && { password: data.password }),
    };

    const result = await updateUser(payload);
    if (!result.success) {
      loadUsers();
      return alert(result.error || "Failed to update user");
    }

    setEditUser(null);
    loadUsers();
  };

  const handleDeleteUser = async (id: string) => {
    const result = await deleteUser(id);
    if (!result.success) return alert(result.error || "Failed to delete user");

    setEditUser(null);
    loadUsers();
  };

  const getSortLabel = () => {
    const labels = [
      statusFilter === "pending" && "Pending Approvals",
      statusFilter === "approved" && "Approved Users",
      statusFilter === "rejected" && "Rejected Users",
      roleFilter === "steward" && "Stewards Only",
      roleFilter === "admin" && "Admins Only",
      sortOrder === "emailAsc" && "Email (A-Z)",
      sortOrder === "emailDesc" && "Email (Z-A)",
    ].filter(Boolean);
    return labels.length > 0 ? labels.join(" · ") : "All Users";
  };

  const handleBack = () => router.push(takeBackDestination());

  return (
    <ProtectedRoute requireAdmin={true}>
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
                <h1 className="text-2xl sm:text-3xl font-bold mt-1 sm:mt-3 leading-tight">Account Management</h1>
                <p className="text-border-soft text-sm sm:text-base mt-0.5 max-w-md">
                  Manage user accounts and permissions
                </p>
              </div>
            </div>

            {/* Right: Add User button + NavBar grouped together */}
            <div className="flex items-center gap-3 mt-2.5">
              <button
                onClick={() => setAddModalVisible(true)}
                className="bg-white text-brand-primary px-6 py-3 rounded-xl font-semibold hover:shadow-lg transition-all flex items-center gap-2"
              >
                <UserPlus className="w-5 h-5" />
                Add User
              </button>
              <div className="w-full sm:w-auto [&>nav]:bg-none [&>nav]:bg-transparent [&>nav]:shadow-none [&>nav]:px-0 [&>nav]:py-0">
                <AdminNavBar />
              </div>
            </div>
          </div>
        </div>
      </div>


        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {/* Stats Bar */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
            <div className="bg-white rounded-2xl p-6 border-2 border-border-soft shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 classic-icon-gradient rounded-xl flex items-center justify-center">
                  <Users className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-text-muted uppercase tracking-wide">Total Users</div>
                  <div className="text-3xl font-bold text-brand-deep">{users.length}</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border-2 border-border-soft shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-status-orange to-status-orange-deep rounded-xl flex items-center justify-center">
                  <Clock className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-text-muted uppercase tracking-wide">Pending</div>
                  <div className="text-3xl font-bold text-brand-deep">
                    {users.filter(u => accountStatus(u) === 'pending').length}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border-2 border-border-soft shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-status-green to-status-green-deep rounded-xl flex items-center justify-center">
                  <CheckCircle className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-text-muted uppercase tracking-wide">Approved</div>
                  <div className="text-3xl font-bold text-brand-deep">
                    {users.filter(u => u.authenticated).length}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl p-6 border-2 border-border-soft shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-gradient-to-br from-status-blue to-status-blue-deep rounded-xl flex items-center justify-center">
                  <Shield className="w-6 h-6 text-white" />
                </div>
                <div>
                  <div className="text-sm font-semibold text-text-muted uppercase tracking-wide">Admins</div>
                  <div className="text-3xl font-bold text-brand-deep">
                    {users.filter(u => u.role === 'admin').length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Search and Filter */}
          <div className="bg-white rounded-2xl p-6 border-2 border-border-soft shadow-sm mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-text-muted" />
                <input
                  className="w-full pl-12 pr-4 py-3.5 bg-page-cream border-2 border-brand-sage rounded-xl text-text-primary placeholder:text-text-muted classic-field-focus focus:border-brand-primary transition-all"
                  placeholder="Search by email..."
                  aria-label="Search by email"
                  type="search"
                  autoComplete="off"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <button
                onClick={() => setSortModalVisible(true)}
                className="px-6 py-3.5 bg-page-cream border-2 border-brand-sage rounded-xl text-brand-deep font-semibold hover:bg-border-soft transition-all flex items-center gap-2"
              >
                <Filter className="w-5 h-5" />
                {getSortLabel()}
                <ChevronDown className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* User List */}
          <div className="bg-white rounded-2xl border-2 border-border-soft shadow-sm overflow-hidden">
            <div className="p-6">
              <h2 className="text-xl font-bold text-brand-deep mb-4 flex items-center gap-2">
                <Users className="w-6 h-6" />
                User Accounts
              </h2>
              
              {loadError && !loading ? (
                <div role="alert" className="text-center py-12">
                  <p className="text-error text-lg font-semibold">{loadError}</p>
                  <button onClick={loadUsers} className="mt-3 font-semibold text-brand-primary underline">Try again</button>
                </div>
              ) : loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="w-12 h-12 border-4 border-border-soft border-t-brand-primary rounded-full animate-spin"></div>
                </div>
              ) : displayedUsers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-border-soft mx-auto mb-4" />
                  <p className="text-text-muted text-lg">No users found</p>
                  <p className="text-text-muted text-sm">Try adjusting your search or filters</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2">
                  {displayedUsers.map((u) => (
                    <div
                      key={u.id}
                      onClick={() => setEditUser(u)}
                      className="p-5 bg-page-cream rounded-xl border-2 border-border-soft cursor-pointer hover:border-brand-primary hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                          <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg ${
                            u.role === 'admin'
                              ? 'classic-icon-gradient'
                              : 'bg-gradient-to-br from-status-blue to-status-blue-deep'
                          }`}>
                            {u.email.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="font-semibold text-brand-deep text-lg">{u.email}</p>
                            <div className="flex items-center gap-2 mt-1">
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                u.role === 'admin'
                                  ? 'bg-brand-primary text-white'
                                  : 'bg-status-blue-deep text-white'
                              }`}>
                                {u.role === 'admin' ? '👑 Admin' : '📝 Steward'}
                              </span>
                              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                accountStatus(u) === 'approved'
                                  ? 'bg-success text-white'
                                  : accountStatus(u) === 'rejected'
                                    ? 'bg-error text-white'
                                    : 'bg-warning-ink text-white'
                              }`}>
                                {accountStatus(u) === 'approved' ? '✓ Approved' : accountStatus(u) === 'rejected' ? '✕ Rejected' : '⏳ Pending'}
                              </span>
                            </div>
                            {u.request && !u.authenticated && (
                              <p className="mt-1 text-sm text-text-muted">{u.request.fullName} · {u.request.reason}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-text-muted group-hover:text-brand-primary transition-colors">
                          <ChevronDown className="w-5 h-5 rotate-[-90deg]" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Add User Modal */}
        {addModalVisible && (
          <AccountDetailsModal
            visible={addModalVisible}
            user={null}
            onClose={() => setAddModalVisible(false)}
            onSave={handleAddUser}
          />
        )}

        {/* Edit User Modal */}
        {editUser && (
          <AccountDetailsModal
            visible
            user={editUser}
            ownAccount={currentUser?.id.toLowerCase() === editUser.id.toLowerCase()}
            onClose={() => setEditUser(null)}
            onSave={handleUpdateUser}
            onDelete={handleDeleteUser}
          />
        )}

        {/* Sort / Filter Modal */}
        {sortModalVisible && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 backdrop-blur-sm"
            onClick={() => setSortModalVisible(false)}
          >
            <div
              className="bg-white rounded-2xl shadow-2xl w-[400px] max-w-[90vw] border-2 border-border-soft overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="classic-header-gradient text-white px-6 py-4">
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <Filter className="w-5 h-5" />
                  Filter & Sort Options
                </h3>
              </div>

              <div className="p-4 space-y-2">
                <button
                  className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                    statusFilter === null && roleFilter === null && sortOrder === null
                      ? 'choice-selected'
                      : 'hover:bg-page-cream text-brand-deep'
                  }`}
                  onClick={() => {
                    setStatusFilter(null);
                    setRoleFilter(null);
                    setSortOrder(null);
                  }}
                >
                  All Users
                </button>

                <div className="border-t border-border-soft pt-2 mt-2">
                  <p className="text-xs font-semibold text-text-muted uppercase px-4 py-1">Approval Status</p>
                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      statusFilter === 'pending'
                        ? 'choice-selected'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setStatusFilter((current) => (current === "pending" ? null : "pending"));
                    }}
                  >
                    ⏳ Pending Approvals
                  </button>

                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      statusFilter === 'approved'
                        ? 'choice-selected'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setStatusFilter((current) => (current === "approved" ? null : "approved"));
                    }}
                  >
                    ✓ Approved Users
                  </button>

                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      statusFilter === 'rejected'
                        ? 'bg-error text-white'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setStatusFilter((current) => (current === "rejected" ? null : "rejected"));
                    }}
                  >
                    ✕ Rejected Users
                  </button>
                </div>

                <div className="border-t border-border-soft pt-2 mt-2">
                  <p className="text-xs font-semibold text-text-muted uppercase px-4 py-1">Sorting</p>
                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      sortOrder === 'emailAsc'
                        ? 'choice-selected'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setSortOrder((current) => (current === "emailAsc" ? null : "emailAsc"));
                    }}
                  >
                    📧 Email (A-Z)
                  </button>

                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      sortOrder === 'emailDesc'
                        ? 'choice-selected'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setSortOrder((current) => (current === "emailDesc" ? null : "emailDesc"));
                    }}
                  >
                    📧 Email (Z-A)
                  </button>
                </div>

                <div className="border-t border-border-soft pt-2 mt-2">
                  <p className="text-xs font-semibold text-text-muted uppercase px-4 py-1">Role</p>
                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      roleFilter === 'steward'
                        ? 'choice-selected'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setRoleFilter((current) => (current === "steward" ? null : "steward"));
                    }}
                  >
                    📝 Stewards Only
                  </button>

                  <button
                    className={`w-full text-left px-4 py-3 rounded-xl font-medium transition-all ${
                      roleFilter === 'admin'
                        ? 'choice-selected'
                        : 'hover:bg-page-cream text-brand-deep'
                    }`}
                    onClick={() => {
                      setRoleFilter((current) => (current === "admin" ? null : "admin"));
                    }}
                  >
                    👑 Admins Only
                  </button>
                </div>
              </div>

              <div className="px-4 pb-4">
                <button
                  className="w-full px-4 py-3 bg-border-soft text-brand-deep rounded-xl font-semibold hover:bg-neutral-hover transition-all"
                  onClick={() => setSortModalVisible(false)}
                >
                  OK
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}

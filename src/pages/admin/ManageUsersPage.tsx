import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, Eye, ArrowRight } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { Beneficiary, User } from "../../types/models";
import { BENEFICIARY_TYPES } from "../../utils/formatters";

export const ManageUsersPage: React.FC = () => {
  const { users, beneficiaries, volunteers, requests, toggleUserActive, currentUser } = usePortal();
  const [directoryTab, setDirectoryTab] = useState<"beneficiaries" | "users">("beneficiaries");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [benTypeFilter, setBenTypeFilter] = useState("All");
  const [viewUser, setViewUser] = useState<User | null>(null);

  const filteredBeneficiaries = useMemo(() => {
    return beneficiaries
      .filter((b) => (benTypeFilter === "All" ? true : b.beneficiaryType === benTypeFilter))
      .filter((b) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          b.beneficiaryName.toLowerCase().includes(q) ||
          b.address.toLowerCase().includes(q) ||
          b.contactNumber.toLowerCase().includes(q) ||
          b.beneficiaryType.toLowerCase().includes(q)
        );
      });
  }, [beneficiaries, benTypeFilter, search]);

  const filteredUsers = useMemo(() => {
    return users
      .filter((u) => (roleFilter === "All" ? true : u.role === roleFilter))
      .filter((u) => {
        if (benTypeFilter === "All") return true;
        const ben = beneficiaries.find((b) => b.userId === u._id);
        return ben?.beneficiaryType === benTypeFilter;
      })
      .filter((u) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.location.toLowerCase().includes(q)
        );
      });
  }, [users, beneficiaries, roleFilter, benTypeFilter, search]);

  const beneficiaryColumns: Column<Beneficiary>[] = [
    {
      key: "name",
      header: "Beneficiary / Institution",
      render: (b) => (
        <div>
          <Link
            to={`/admin/beneficiaries/${b._id}`}
            className="font-bold text-[#1F2A33] hover:text-[#2D5A4A] hover:underline"
          >
            {b.beneficiaryName}
          </Link>
          <p className="text-xs text-[#52606D]">
            {b._id} {b.isAssisted ? "· Assisted Registration" : "· Self-Registered"}
          </p>
        </div>
      ),
    },
    {
      key: "type",
      header: "Category",
      render: (b) => (
        <span className="px-2.5 py-1 rounded-md bg-[#E8F0EC] text-[#214438] text-xs font-bold">
          {b.beneficiaryType}
        </span>
      ),
    },
    {
      key: "scale",
      header: "People / Contact",
      render: (b) => (
        <div className="text-xs">
          <p className="font-semibold text-[#1F2A33] tabular-nums">
            {b.numberOfPeople ?? b.population ?? 1} people · {b.contactNumber}
          </p>
          <p className="text-[#52606D] max-w-[220px] truncate">{b.address}</p>
        </div>
      ),
    },
    {
      key: "requests",
      header: "Requests",
      render: (b) => {
        const count = requests.filter((r) => r.beneficiaryId === b._id).length;
        return <span className="font-mono font-bold text-[#2D5A4A] tabular-nums">{count}</span>;
      },
    },
    {
      key: "actions",
      header: "Profile",
      render: (b) => (
        <Link
          to={`/admin/beneficiaries/${b._id}`}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#2D5A4A] text-white text-xs font-semibold hover:bg-[#214438]"
        >
          <span>Profile</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      ),
    },
  ];

  const userColumns: Column<User>[] = [
    {
      key: "name",
      header: "User Name",
      render: (u) => (
        <div>
          <p className="font-semibold text-[#1F2A33]">{u.name}</p>
          <p className="text-xs text-[#52606D]">{u.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Role & Group",
      render: (u) => {
        const ben = beneficiaries.find((b) => b.userId === u._id);
        return (
          <div>
            <p className="font-semibold text-[#1F2A33]">{u.role}</p>
            {ben && (
              <Link
                to={`/admin/beneficiaries/${ben._id}`}
                className="text-xs text-[#2D5A4A] hover:underline"
              >
                {ben.beneficiaryName} ({ben.beneficiaryType})
              </Link>
            )}
          </div>
        );
      },
    },
    {
      key: "phone",
      header: "Phone & Location",
      render: (u) => (
        <div>
          <p className="font-mono text-xs tabular-nums">{u.phone}</p>
          <p className="text-xs text-[#52606D] max-w-[200px] truncate">{u.location}</p>
        </div>
      ),
    },
    {
      key: "status",
      header: "Account Status",
      render: (u) => <StatusBadge status={u.active ? "Active" : "Inactive"} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (u) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewUser(u)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#D8D0BC] text-xs font-semibold hover:bg-[#FBF7F0]"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>View</span>
          </button>
          {u._id !== currentUser?._id && (
            <button
              type="button"
              onClick={() => toggleUserActive(u._id)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                u.active
                  ? "border-[#B5483A]/40 text-[#8E2F23] bg-[#FCECE9]"
                  : "border-[#2D5A4A]/40 text-[#214438] bg-[#E8F0EC]"
              }`}
            >
              {u.active ? "Deactivate" : "Activate"}
            </button>
          )}
        </div>
      ),
    },
  ];

  const viewBen = viewUser ? beneficiaries.find((b) => b.userId === viewUser._id) : null;
  const viewVol = viewUser ? volunteers.find((v) => v.userId === viewUser._id) : null;

  return (
    <DashboardLayout
      title="Users & Beneficiaries"
      subtitle="Browse all beneficiary categories (including assisted offline villagers), inspect profiles, and manage portal accounts."
    >
      {/* Switch Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        <button
          type="button"
          onClick={() => setDirectoryTab("beneficiaries")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold ${
            directoryTab === "beneficiaries"
              ? "bg-[#2D5A4A] text-white"
              : "text-[#52606D] hover:text-[#1F2A33]"
          }`}
        >
          Beneficiaries Directory ({beneficiaries.length})
        </button>
        <button
          type="button"
          onClick={() => setDirectoryTab("users")}
          className={`px-4 py-2 rounded-lg text-sm font-semibold ${
            directoryTab === "users"
              ? "bg-[#2D5A4A] text-white"
              : "text-[#52606D] hover:text-[#1F2A33]"
          }`}
        >
          Registered User Accounts ({users.length})
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search users and beneficiaries"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category, phone, or locality..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
          />
        </div>

        <select
          aria-label="Filter by beneficiary type"
          value={benTypeFilter}
          onChange={(e) => setBenTypeFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Beneficiary Types</option>
          {BENEFICIARY_TYPES.map((bt) => (
            <option key={bt} value={bt}>
              {bt}
            </option>
          ))}
        </select>

        {directoryTab === "users" && (
          <select
            aria-label="Filter by role"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
          >
            <option value="All">All Roles</option>
            <option value="Beneficiary">Beneficiary</option>
            <option value="Donor">Donor</option>
            <option value="Volunteer">Volunteer</option>
            <option value="Administrator">Administrator</option>
          </select>
        )}
      </div>

      {directoryTab === "beneficiaries" ? (
        <DataTable
          columns={beneficiaryColumns}
          data={filteredBeneficiaries}
          keyExtractor={(b) => b._id}
          emptyTitle="No beneficiaries match your filter"
        />
      ) : (
        <DataTable columns={userColumns} data={filteredUsers} keyExtractor={(u) => u._id} />
      )}

      <Modal
        isOpen={Boolean(viewUser)}
        onClose={() => setViewUser(null)}
        title={viewUser?.name || "User Details"}
        subtitle={`${viewUser?.role || ""} · ${viewUser?.email || ""}`}
      >
        {viewUser && (
          <div className="space-y-4 text-sm">
            <div className="p-4 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8] space-y-2">
              <p>
                <span className="font-semibold">Phone:</span> {viewUser.phone}
              </p>
              <p>
                <span className="font-semibold">Address:</span> {viewUser.address}
              </p>
              <p>
                <span className="font-semibold">Location:</span> {viewUser.location}
              </p>
              <p>
                <span className="font-semibold">Account State:</span>{" "}
                {viewUser.active ? "Active" : "Deactivated"}
              </p>
            </div>

            {viewBen && (
              <div className="p-4 rounded-xl bg-[#E8F0EC]/60 border border-[#2D5A4A]/20 space-y-2">
                <p className="font-semibold text-[#214438]">Beneficiary Profile ({viewBen._id})</p>
                <p>Organization / Family: {viewBen.beneficiaryName}</p>
                <p>Type: {viewBen.beneficiaryType}</p>
                <p>Contact: {viewBen.contactNumber}</p>
                <Link
                  to={`/admin/beneficiaries/${viewBen._id}`}
                  className="inline-block text-xs font-bold text-[#2D5A4A] underline pt-1"
                >
                  Open Full Beneficiary Profile →
                </Link>
              </div>
            )}

            {viewVol && (
              <div className="p-4 rounded-xl bg-[#FDF3E4] border border-[#D98324]/30 space-y-1.5">
                <p className="font-semibold text-[#7A440B]">Volunteer Profile ({viewVol._id})</p>
                <p>Skills: {viewVol.skills}</p>
                <p>Availability: {viewVol.availability}</p>
                <p>Assigned Tasks: {viewVol.assignedTask.length}</p>
              </div>
            )}
          </div>
        )}
      </Modal>
    </DashboardLayout>
  );
};

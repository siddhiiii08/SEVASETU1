import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, PlusCircle } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { HelpRequest } from "../../types/models";
import { formatDate, RESOURCE_TYPES } from "../../utils/formatters";

export const MyRequestsPage: React.FC = () => {
  const { currentBeneficiary, requests } = usePortal();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [resourceFilter, setResourceFilter] = useState("All");
  const [dateFilter, setDateFilter] = useState("");

  const filtered = useMemo(() => {
    return requests
      .filter((r) => r.beneficiaryId === currentBeneficiary?._id)
      .filter((r) => (statusFilter === "All" ? true : r.status === statusFilter))
      .filter((r) => (resourceFilter === "All" ? true : r.resourceType === resourceFilter))
      .filter((r) => (dateFilter ? r.requestDate.startsWith(dateFilter) : true))
      .filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          r._id.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.resourceType.toLowerCase().includes(q)
        );
      });
  }, [requests, currentBeneficiary, statusFilter, resourceFilter, dateFilter, search]);

  const columns: Column<HelpRequest>[] = [
    {
      key: "id",
      header: "Request ID",
      render: (r) => <span className="font-mono font-semibold text-[#2D5A4A]">{r._id}</span>,
    },
    {
      key: "resource",
      header: "Essential Item",
      render: (r) => (
        <div>
          <p className="font-semibold text-[#1F2A33]">{r.resourceType}</p>
          <p className="text-xs text-[#52606D] max-w-xs truncate">{r.description}</p>
        </div>
      ),
    },
    {
      key: "qty",
      header: "Quantity",
      align: "right",
      render: (r) => <span className="font-semibold tabular-nums">{r.quantity}</span>,
    },
    {
      key: "urgency",
      header: "Urgency",
      render: (r) => <StatusBadge status={r.urgency} />,
    },
    {
      key: "date",
      header: "Submitted Date",
      render: (r) => <span className="tabular-nums">{formatDate(r.requestDate)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (r) => <StatusBadge status={r.status} />,
    },
    {
      key: "action",
      header: "Tracking",
      render: (r) => (
        <Link
          to={`/beneficiary/track/${r._id}`}
          className="text-sm font-semibold text-[#2D5A4A] hover:underline whitespace-nowrap"
        >
          Track →
        </Link>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="My Requests"
      subtitle="Search and filter all essential supply requests you have submitted."
      action={
        <Link
          to="/beneficiary/new-request"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
        >
          <PlusCircle className="w-4 h-4" aria-hidden="true" />
          <span>New Request</span>
        </Link>
      }
    >
      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search requests"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ID or description..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Approved">Approved</option>
          <option value="Delivered">Delivered</option>
          <option value="Rejected">Rejected</option>
        </select>

        <select
          aria-label="Filter by resource type"
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Essentials</option>
          {RESOURCE_TYPES.map((rt) => (
            <option key={rt} value={rt}>
              {rt}
            </option>
          ))}
        </select>

        <input
          type="date"
          aria-label="Filter by request date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        />
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(r) => r._id}
        emptyTitle="No matching requests"
        emptyMessage="Adjust your filters or submit a new essential supply request."
        emptyAction={
          <Link
            to="/beneficiary/new-request"
            className="px-5 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
          >
            New Request
          </Link>
        }
      />
    </DashboardLayout>
  );
};

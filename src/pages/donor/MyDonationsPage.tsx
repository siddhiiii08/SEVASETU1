import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Gift, Search } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { Donation } from "../../types/models";
import { formatDate } from "../../utils/formatters";

export const MyDonationsPage: React.FC = () => {
  const { currentUser, donations } = usePortal();
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return donations
      .filter((d) => d.donorId === currentUser?._id)
      .filter((d) => (statusFilter === "All" ? true : d.status === statusFilter))
      .filter((d) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          d._id.toLowerCase().includes(q) ||
          d.resourceType.toLowerCase().includes(q) ||
          d.note.toLowerCase().includes(q)
        );
      });
  }, [donations, currentUser, statusFilter, search]);

  const columns: Column<Donation>[] = [
    {
      key: "id",
      header: "Donation ID",
      render: (d) => <span className="font-mono font-semibold text-[#2D5A4A]">{d._id}</span>,
    },
    {
      key: "resource",
      header: "Resource Type",
      render: (d) => (
        <div>
          <p className="font-semibold text-[#1F2A33]">{d.resourceType}</p>
          {d.note && <p className="text-xs text-[#52606D] max-w-xs truncate">{d.note}</p>}
        </div>
      ),
    },
    {
      key: "qty",
      header: "Quantity",
      align: "right",
      render: (d) => <span className="font-semibold tabular-nums">{d.quantity}</span>,
    },
    {
      key: "date",
      header: "Date",
      render: (d) => <span className="tabular-nums">{formatDate(d.donationDate)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: "inventory",
      header: "Depot Stock",
      render: (d) => (
        <span className="text-xs text-[#52606D]">
          {d.addedToInventory ? "Added to inventory" : "Pending intake"}
        </span>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="My Donations"
      subtitle="Track every donation from initial offer to collection and inventory intake."
      action={
        <Link
          to="/donor/donate"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
        >
          <Gift className="w-4 h-4" aria-hidden="true" />
          <span>Donate Now</span>
        </Link>
      }
    >
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search donations"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search donation ID, resource, or note..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
          />
        </div>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Accepted">Accepted</option>
          <option value="Collected">Collected</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        data={filtered}
        keyExtractor={(d) => d._id}
        emptyTitle="No donations match your filter"
        emptyMessage="Contribute essentials whenever you can to support nearby families."
      />
    </DashboardLayout>
  );
};

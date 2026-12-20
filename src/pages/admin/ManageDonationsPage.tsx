import React, { useState, useMemo } from "react";
import { Check, X, PackagePlus } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { Donation } from "../../types/models";
import { formatDate } from "../../utils/formatters";

export const ManageDonationsPage: React.FC = () => {
  const { donations, users, setDonationStatus, addDonationToInventory } = usePortal();
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = useMemo(
    () =>
      donations.filter((d) => (statusFilter === "All" ? true : d.status === statusFilter)),
    [donations, statusFilter]
  );

  const columns: Column<Donation>[] = [
    {
      key: "id",
      header: "Donation ID",
      render: (d) => <span className="font-mono font-semibold text-[#2D5A4A]">{d._id}</span>,
    },
    {
      key: "donor",
      header: "Donor",
      render: (d) => {
        const donor = users.find((u) => u._id === d.donorId);
        return (
          <div>
            <p className="font-semibold text-[#1F2A33]">{donor?.name || d.donorId}</p>
            <p className="text-xs text-[#52606D] max-w-[200px] truncate">{d.pickupAddress}</p>
          </div>
        );
      },
    },
    {
      key: "resource",
      header: "Resource & Qty",
      render: (d) => (
        <div>
          <p className="font-semibold">
            {d.resourceType} · <span className="tabular-nums">{d.quantity}</span>
          </p>
          {d.note && <p className="text-xs text-[#52606D] max-w-xs truncate">{d.note}</p>}
        </div>
      ),
    },
    {
      key: "date",
      header: "Donation Date",
      render: (d) => <span className="tabular-nums">{formatDate(d.donationDate)}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (d) => <StatusBadge status={d.status} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (d) => (
        <div className="flex flex-wrap items-center gap-1.5">
          {d.status === "Pending" && (
            <>
              <button
                type="button"
                onClick={() => setDonationStatus(d._id, "Accepted")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#2D5A4A] text-white text-xs font-semibold hover:bg-[#214438]"
              >
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Accept</span>
              </button>
              <button
                type="button"
                onClick={() => setDonationStatus(d._id, "Rejected")}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FCECE9] border border-[#B5483A]/40 text-[#8E2F23] text-xs font-semibold"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reject</span>
              </button>
            </>
          )}

          {!d.addedToInventory && d.status !== "Rejected" && (
            <button
              type="button"
              onClick={() => addDonationToInventory(d._id)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#FDF3E4] border border-[#D98324] text-[#7A440B] text-xs font-semibold hover:bg-[#FBE6C5]"
            >
              <PackagePlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Add to inventory</span>
            </button>
          )}

          {d.addedToInventory && (
            <span className="text-xs font-medium text-[#2D5A4A]">In depot stock</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <DashboardLayout
      title="Manage Donations"
      subtitle="Accept or decline donor pledges and transfer collected supplies directly into depot inventory."
    >
      <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        {["All", "Pending", "Accepted", "Collected", "Rejected"].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 rounded-lg text-sm font-semibold transition-colors ${
              statusFilter === st
                ? "bg-[#2D5A4A] text-white"
                : "text-[#52606D] hover:text-[#1F2A33]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(d) => d._id} />
    </DashboardLayout>
  );
};

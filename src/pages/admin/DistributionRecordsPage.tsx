import React, { useState, useMemo } from "react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { Distribution } from "../../types/models";
import { formatDate } from "../../utils/formatters";

export const DistributionRecordsPage: React.FC = () => {
  const { distributions, volunteers, users } = usePortal();
  const [statusFilter, setStatusFilter] = useState("All");

  const filtered = useMemo(
    () =>
      distributions.filter((d) =>
        statusFilter === "All" ? true : d.deliveryStatus === statusFilter
      ),
    [distributions, statusFilter]
  );

  const columns: Column<Distribution>[] = [
    {
      key: "id",
      header: "Distribution ID",
      render: (d) => <span className="font-mono font-semibold text-[#2D5A4A]">{d._id}</span>,
    },
    {
      key: "requestId",
      header: "Request ID",
      render: (d) => <span className="font-mono text-[#1F2A33]">{d.requestId}</span>,
    },
    {
      key: "volunteer",
      header: "Assigned Volunteer",
      render: (d) => {
        const vol = volunteers.find((v) => v._id === d.volunteerId);
        const u = vol ? users.find((usr) => usr._id === vol.userId) : null;
        return <span>{u?.name || "Unassigned"}</span>;
      },
    },
    {
      key: "resource",
      header: "Resource Type",
      render: (d) => <span className="font-semibold">{d.resourceType}</span>,
    },
    {
      key: "qty",
      header: "Quantity",
      align: "right",
      render: (d) => <span className="font-semibold tabular-nums">{d.quantity}</span>,
    },
    {
      key: "date",
      header: "Distribution Date",
      render: (d) => <span className="tabular-nums">{formatDate(d.distributionDate)}</span>,
    },
    {
      key: "status",
      header: "Delivery Status",
      render: (d) => <StatusBadge status={d.deliveryStatus} />,
    },
  ];

  return (
    <DashboardLayout
      title="Distribution Records"
      subtitle="Complete audit log of all allocated and delivered essential aid packages."
    >
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        {["All", "Allocated", "Collected", "Out for Delivery", "Delivered"].map((st) => (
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

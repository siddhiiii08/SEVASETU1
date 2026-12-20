import React, { useState, useMemo } from "react";
import { Search } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { StockMovement } from "../../types/models";
import { formatDateTime } from "../../utils/formatters";

export const StockMovementsPage: React.FC = () => {
  const { stockMovements, inventory, campaigns } = usePortal();
  const [typeFilter, setTypeFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    return stockMovements
      .filter((m) => (typeFilter === "All" ? true : m.type === typeFilter))
      .filter((m) => {
        if (!search.trim()) return true;
        const item = inventory.find((i) => i._id === m.inventoryId);
        const q = search.toLowerCase();
        return (
          m.reference.toLowerCase().includes(q) ||
          m.performedBy.toLowerCase().includes(q) ||
          (m.reason || "").toLowerCase().includes(q) ||
          (item?.itemName.toLowerCase().includes(q) ?? false)
        );
      });
  }, [stockMovements, inventory, typeFilter, search]);

  const columns: Column<StockMovement>[] = [
    {
      key: "date",
      header: "Date & Time",
      render: (m) => (
        <span className="font-mono text-xs tabular-nums text-[#52606D]">
          {formatDateTime(m.date)}
        </span>
      ),
    },
    {
      key: "item",
      header: "Inventory Item",
      render: (m) => {
        const item = inventory.find((i) => i._id === m.inventoryId);
        return (
          <div>
            <p className="font-semibold text-[#1F2A33]">{item?.itemName || m.inventoryId}</p>
            <p className="text-xs text-[#52606D]">{m.reason || "Standard ledger movement"}</p>
          </div>
        );
      },
    },
    {
      key: "type",
      header: "Type",
      render: (m) => <StatusBadge status={m.type} />,
    },
    {
      key: "qty",
      header: "Quantity",
      align: "right",
      render: (m) => (
        <span className="font-mono font-bold tabular-nums">
          {m.type === "IN" ? `+${m.quantity}` : m.type === "OUT" ? `-${m.quantity}` : m.quantity}
        </span>
      ),
    },
    {
      key: "ref",
      header: "Linked Ref / Campaign",
      render: (m) => {
        const camp = m.campaignId ? campaigns.find((c) => c._id === m.campaignId) : null;
        return (
          <div>
            <span className="font-mono text-xs font-semibold text-[#2D5A4A]">{m.reference}</span>
            {camp && <p className="text-xs text-[#52606D] truncate max-w-[180px]">{camp.title}</p>}
          </div>
        );
      },
    },
    {
      key: "by",
      header: "Performed By",
      render: (m) => <span className="text-sm">{m.performedBy}</span>,
    },
  ];

  return (
    <DashboardLayout
      title="Stock Movement Log"
      subtitle="Full audit trail of every donation intake (IN), request allocation (OUT), and stock adjustment (ADJUST)."
    >
      <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#52606D] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            aria-label="Search stock movements"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search item, reference ID, reason, or staff..."
            className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
          />
        </div>

        <select
          aria-label="Filter by movement type"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl border border-[#D8D0BC] text-sm bg-white"
        >
          <option value="All">All Movements</option>
          <option value="IN">Additions (IN)</option>
          <option value="OUT">Allocations (OUT)</option>
          <option value="ADJUST">Adjustments (ADJUST)</option>
        </select>
      </div>

      <DataTable columns={columns} data={filtered} keyExtractor={(m) => m._id} />
    </DashboardLayout>
  );
};

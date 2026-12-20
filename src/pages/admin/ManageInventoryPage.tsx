import React, { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Plus,
  Edit3,
  SlidersHorizontal,
  Trash2,
  AlertTriangle,
  Search,
  History,
  CalendarClock,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { DataTable, Column } from "../../components/DataTable";
import { StatusBadge } from "../../components/StatusBadge";
import { Modal } from "../../components/Modal";
import { usePortal } from "../../context/PortalContext";
import { InventoryCategory, InventoryItem } from "../../types/models";
import {
  formatDate,
  formatDateTime,
  getInventoryStatus,
  INVENTORY_CATEGORIES,
  isExpiringSoon,
} from "../../utils/formatters";

const CAT_COLORS: Record<string, string> = {
  Food: "#2D5A4A",
  Water: "#2563EB",
  Medicines: "#B5483A",
  Clothing: "#D98324",
  Blankets: "#6D4C3D",
  Hygiene: "#0D9488",
  Other: "#64748B",
};

export const ManageInventoryPage: React.FC = () => {
  const {
    inventory,
    collectionCenters,
    campaigns,
    stockMovements,
    addStockToInventory,
    adjustInventoryStock,
    createInventoryItem,
    removeInventoryItem,
  } = usePortal();

  const [activeTab, setActiveTab] = useState<"table" | "campaign" | "charts">("table");

  // Filters
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [centerFilter, setCenterFilter] = useState("All");
  const [expiryFilter, setExpiryFilter] = useState("All");
  const [campaignFilter, setCampaignFilter] = useState("All");

  // Modals
  const [addStockItem, setAddStockItem] = useState<InventoryItem | null>(null);
  const [addQty, setAddQty] = useState("25");
  const [addReason, setAddReason] = useState("Procurement / Restock");

  const [editItem, setEditItem] = useState<InventoryItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editCat, setEditCat] = useState<InventoryCategory>("Food");
  const [editUnit, setEditUnit] = useState("packs");
  const [editReorder, setEditReorder] = useState("20");
  const [editExpiry, setEditExpiry] = useState("");
  const [editCenterId, setEditCenterId] = useState("");
  const [editCampaignId, setEditCampaignId] = useState("");

  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustDelta, setAdjustDelta] = useState("-5");
  const [adjustReason, setAdjustReason] = useState("");

  const [deleteTarget, setDeleteTarget] = useState<InventoryItem | null>(null);

  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newCat, setNewCat] = useState<InventoryCategory>("Food");
  const [newUnit, setNewUnit] = useState("packs");
  const [newQty, setNewQty] = useState("30");
  const [newReorder, setNewReorder] = useState("15");
  const [newExpiry, setNewExpiry] = useState("");
  const [newCenterId, setNewCenterId] = useState(collectionCenters[0]?._id || "CTR-01");
  const [newCampaignId, setNewCampaignId] = useState("");

  // Alerts
  const outOfStockItems = inventory.filter((i) => i.availableQuantity <= 0);
  const lowStockItems = inventory.filter(
    (i) => i.availableQuantity > 0 && i.availableQuantity <= i.reorderLevel
  );
  const expiringItems = inventory.filter((i) => isExpiringSoon(i.expiryDate, 30));

  const filtered = useMemo(() => {
    return inventory
      .filter((i) => (catFilter === "All" ? true : i.category === catFilter))
      .filter((i) => (statusFilter === "All" ? true : getInventoryStatus(i) === statusFilter))
      .filter((i) => (centerFilter === "All" ? true : i.collectionCenterId === centerFilter))
      .filter((i) =>
        campaignFilter === "All"
          ? true
          : campaignFilter === "General"
          ? !i.campaignId
          : i.campaignId === campaignFilter
      )
      .filter((i) => {
        if (expiryFilter === "All") return true;
        if (expiryFilter === "30") return isExpiringSoon(i.expiryDate, 30);
        if (expiryFilter === "90") return isExpiringSoon(i.expiryDate, 90);
        if (expiryFilter === "None") return !i.expiryDate;
        return true;
      })
      .filter((i) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          i.itemName.toLowerCase().includes(q) ||
          i.storageLocation.toLowerCase().includes(q) ||
          i.category.toLowerCase().includes(q)
        );
      });
  }, [
    inventory,
    catFilter,
    statusFilter,
    centerFilter,
    campaignFilter,
    expiryFilter,
    search,
  ]);

  const openEdit = (item: InventoryItem) => {
    setEditItem(item);
    setEditName(item.itemName);
    setEditCat(item.category);
    setEditUnit(item.unit);
    setEditReorder(String(item.reorderLevel));
    setEditExpiry(item.expiryDate || "");
    setEditCenterId(item.collectionCenterId);
    setEditCampaignId(item.campaignId || "");
  };

  const handleConfirmAddStock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addStockItem) return;
    await addStockToInventory(
      addStockItem._id,
      Math.max(1, Number(addQty) || 0),
      addReason.trim() || "Direct restock"
    );
    setAddStockItem(null);
  };

  const handleConfirmEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editItem) return;
    await addStockToInventory(editItem._id, 0, "Metadata edit", {
      itemName: editName.trim(),
      category: editCat,
      resourceType: editCat === "Water" ? "Drinking Water" : editCat,
      unit: editUnit,
      reorderLevel: Math.max(1, Number(editReorder) || 10),
      expiryDate: editExpiry || null,
      collectionCenterId: editCenterId,
      campaignId: editCampaignId || null,
    });
    setEditItem(null);
  };

  const handleConfirmAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustItem || !adjustReason.trim()) return;
    await adjustInventoryStock(adjustItem._id, Number(adjustDelta) || 0, adjustReason.trim());
    setAdjustItem(null);
    setAdjustReason("");
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    try {
      await createInventoryItem({
        itemName: newName.trim(),
        category: newCat,
        unit: newUnit,
        availableQuantity: Math.max(0, Number(newQty) || 0),
        reorderLevel: Math.max(1, Number(newReorder) || 10),
        expiryDate: newExpiry || null,
        collectionCenterId: newCenterId || collectionCenters[0]?._id || "CTR-01",
        campaignId: newCampaignId || null,
      });
      setCreateOpen(false);
      setNewName("");
    } catch {
      // Error surfaced via toast/API layer
    }
  };

  const columns: Column<InventoryItem>[] = [
    {
      key: "item",
      header: "Item Name",
      render: (item) => (
        <div>
          <p className="font-semibold text-[#1F2A33]">{item.itemName}</p>
          {item.campaignId && (
            <p className="text-[11px] text-[#2D5A4A] font-medium">
              Reserved: {campaigns.find((c) => c._id === item.campaignId)?.title || item.campaignId}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "cat",
      header: "Category",
      render: (item) => <span className="text-xs font-semibold">{item.category}</span>,
    },
    {
      key: "unit",
      header: "Unit",
      render: (item) => <span className="text-xs text-[#52606D]">{item.unit}</span>,
    },
    {
      key: "avail",
      header: "Available",
      align: "right",
      render: (item) => <span className="font-bold tabular-nums">{item.availableQuantity}</span>,
    },
    {
      key: "alloc",
      header: "Allocated",
      align: "right",
      render: (item) => (
        <span className="tabular-nums text-[#52606D]">{item.allocatedQuantity}</span>
      ),
    },
    {
      key: "rem",
      header: "Remaining",
      align: "right",
      render: (item) => (
        <span className="font-mono font-semibold tabular-nums text-[#2D5A4A]">
          {item.availableQuantity}
        </span>
      ),
    },
    {
      key: "reorder",
      header: "Reorder Lvl",
      align: "right",
      render: (item) => <span className="tabular-nums text-xs">{item.reorderLevel}</span>,
    },
    {
      key: "expiry",
      header: "Expiry Date",
      render: (item) => (
        <span
          className={`text-xs font-mono tabular-nums ${
            isExpiringSoon(item.expiryDate, 30) ? "text-[#B5483A] font-bold" : "text-[#52606D]"
          }`}
        >
          {item.expiryDate ? formatDate(item.expiryDate) : "N/A"}
        </span>
      ),
    },
    {
      key: "loc",
      header: "Storage Location",
      render: (item) => (
        <span className="text-xs text-[#1F2A33] block max-w-[160px] truncate">
          {item.storageLocation}
        </span>
      ),
    },
    {
      key: "updated",
      header: "Last Updated",
      render: (item) => (
        <span className="text-[11px] font-mono tabular-nums text-[#52606D]">
          {formatDateTime(item.lastUpdated)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (item) => <StatusBadge status={getInventoryStatus(item)} />,
    },
    {
      key: "actions",
      header: "Actions",
      render: (item) => (
        <div className="flex items-center gap-1">
          <button
            type="button"
            title="Add Stock"
            onClick={() => {
              setAddStockItem(item);
              setAddQty("25");
              setAddReason("Restock shipment");
            }}
            className="p-1.5 rounded-lg bg-[#E8F0EC] text-[#214438] hover:bg-[#D7E6DF]"
            aria-label={`Add stock to ${item.itemName}`}
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Edit Item"
            onClick={() => openEdit(item)}
            className="p-1.5 rounded-lg border border-[#D8D0BC] hover:bg-[#FBF7F0]"
            aria-label={`Edit ${item.itemName}`}
          >
            <Edit3 className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Adjust Stock"
            onClick={() => {
              setAdjustItem(item);
              setAdjustDelta("-2");
              setAdjustReason("");
            }}
            className="p-1.5 rounded-lg bg-[#FDF3E4] border border-[#D98324]/40 text-[#7A440B]"
            aria-label={`Adjust stock for ${item.itemName}`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            title="Delete Item"
            onClick={() => setDeleteTarget(item)}
            className="p-1.5 rounded-lg bg-[#FCECE9] text-[#8E2F23]"
            aria-label={`Delete ${item.itemName}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      ),
    },
  ];

  // Chart calculations
  const categoryBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    inventory.forEach((i) => {
      counts[i.category] = (counts[i.category] || 0) + 1;
    });
    const total = inventory.length || 1;
    return Object.entries(counts).map(([cat, count]) => ({
      cat,
      count,
      pct: Math.round((count / total) * 100),
      color: CAT_COLORS[cat] || "#64748B",
    }));
  }, [inventory]);

  const maxAvail = Math.max(...inventory.map((i) => i.availableQuantity), 1);

  const stockInVsOut = useMemo(() => {
    const days = ["Dec 07", "Dec 08", "Dec 09", "Dec 10", "Dec 11", "Dec 12"];
    return days.map((label, idx) => {
      const daySuffix = `2026-12-0${7 + idx}`.replace("010", "10").replace("011", "11").replace("012", "12");
      const inQty = stockMovements
        .filter((m) => m.type === "IN" && m.date.startsWith(daySuffix))
        .reduce((s, m) => s + m.quantity, 0);
      const outQty = stockMovements
        .filter((m) => m.type === "OUT" && m.date.startsWith(daySuffix))
        .reduce((s, m) => s + m.quantity, 0);
      return { label, inQty, outQty };
    });
  }, [stockMovements]);

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offsetAcc = 0;

  return (
    <DashboardLayout
      title="Advanced Inventory Management"
      subtitle="Track quantities, expiry windows, collection center locations, campaign reserves, and analytics."
      action={
        <div className="flex items-center gap-2">
          <Link
            to="/admin/stock-movements"
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm font-semibold hover:bg-[#FBF7F0]"
          >
            <History className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
            <span>Movement Log</span>
          </Link>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Add Item</span>
          </button>
        </div>
      }
    >
      {/* Alerts Banner Row */}
      {(outOfStockItems.length > 0 || lowStockItems.length > 0 || expiringItems.length > 0) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {(outOfStockItems.length > 0 || lowStockItems.length > 0) && (
            <div className="rounded-xl border border-[#B5483A]/35 bg-[#FCECE9] p-4 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B5483A] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-[#7A271D] space-y-1">
                <p className="font-bold text-sm">
                  Stock Alert: {outOfStockItems.length} Out of Stock · {lowStockItems.length} Low
                  Stock
                </p>
                <p>
                  {[...outOfStockItems, ...lowStockItems]
                    .map((i) => `${i.itemName} (${i.availableQuantity} ${i.unit})`)
                    .join(" · ")}
                </p>
              </div>
            </div>
          )}

          {expiringItems.length > 0 && (
            <div className="rounded-xl border border-[#D98324]/40 bg-[#FDF3E4] p-4 flex items-start gap-3">
              <CalendarClock className="w-5 h-5 text-[#9A5912] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="text-xs text-[#7A440B] space-y-1">
                <p className="font-bold text-sm">
                  Expiring Soon ({expiringItems.length} items within 30 days)
                </p>
                <p>
                  {expiringItems
                    .map((i) => `${i.itemName} (Exp: ${formatDate(i.expiryDate)})`)
                    .join(" · ")}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* View Switcher Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        {(
          [
            { key: "table", label: "Inventory Table" },
            { key: "campaign", label: "Stock by Campaign" },
            { key: "charts", label: "Visual Charts" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              activeTab === tab.key
                ? "bg-[#2D5A4A] text-white"
                : "text-[#52606D] hover:text-[#1F2A33]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "table" && (
        <>
          {/* Filters */}
          <div className="bg-white rounded-xl border border-[#E5DEC9] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search
                className="w-4 h-4 text-[#52606D] absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search inventory"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item or warehouse..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#D8D0BC] text-xs"
              />
            </div>

            <select
              aria-label="Category filter"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-xs bg-white"
            >
              <option value="All">All Categories</option>
              {INVENTORY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Status filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-xs bg-white"
            >
              <option value="All">All Statuses</option>
              <option value="In stock">In stock</option>
              <option value="Low stock">Low stock</option>
              <option value="Out of stock">Out of stock</option>
              <option value="Expiring soon">Expiring soon</option>
            </select>

            <select
              aria-label="Location filter"
              value={centerFilter}
              onChange={(e) => setCenterFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#D8D0BC] text-xs bg-white"
            >
              <option value="All">All Centers</option>
              {collectionCenters.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>

            <div className="flex gap-2">
              <select
                aria-label="Expiry window"
                value={expiryFilter}
                onChange={(e) => setExpiryFilter(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                <option value="All">Any Expiry</option>
                <option value="30">Exp ≤ 30d</option>
                <option value="90">Exp ≤ 90d</option>
                <option value="None">Non-perishable</option>
              </select>
              <select
                aria-label="Campaign filter"
                value={campaignFilter}
                onChange={(e) => setCampaignFilter(e.target.value)}
                className="flex-1 px-2.5 py-2 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                <option value="All">All Campaigns</option>
                <option value="General">General</option>
                {campaigns.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.disasterType}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <DataTable
            columns={columns}
            data={filtered}
            keyExtractor={(i) => i._id}
            rowHighlight={(item) => {
              const st = getInventoryStatus(item);
              if (st === "Out of stock") return "bg-[#FCECE9]/75";
              if (st === "Low stock" || st === "Expiring soon") return "bg-[#FDF3E4]/60";
              return "";
            }}
          />
        </>
      )}

      {activeTab === "campaign" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {campaigns.map((camp) => {
            const reserved = inventory.filter((i) => i.campaignId === camp._id);
            return (
              <div
                key={camp._id}
                className="bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-mono font-semibold text-[#52606D]">{camp._id}</p>
                    <h2 className="text-lg font-bold text-[#1F2A33]">{camp.title}</h2>
                  </div>
                  <StatusBadge status={camp.status} />
                </div>

                {reserved.length === 0 ? (
                  <p className="text-sm text-[#52606D]">No stock reserved specifically for this campaign.</p>
                ) : (
                  <ul className="space-y-2 text-sm">
                    {reserved.map((item) => (
                      <li
                        key={item._id}
                        className="flex items-center justify-between p-3 rounded-xl bg-[#FBF7F0] border border-[#EFE9D8]"
                      >
                        <div>
                          <p className="font-semibold text-[#1F2A33]">{item.itemName}</p>
                          <p className="text-xs text-[#52606D]">{item.storageLocation}</p>
                        </div>
                        <div className="text-right font-mono text-xs tabular-nums">
                          <p className="font-bold text-[#2D5A4A]">
                            {item.availableQuantity} {item.unit} avail
                          </p>
                          <p className="text-[#52606D]">{item.allocatedQuantity} allocated</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "charts" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Stock Levels Bar Chart */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F2A33]">Stock Levels Across Top Items</h2>
            <div className="space-y-3">
              {inventory.slice(0, 8).map((item) => {
                const pct = Math.max(4, Math.round((item.availableQuantity / maxAvail) * 100));
                const st = getInventoryStatus(item);
                const barColor =
                  st === "Out of stock"
                    ? "#B5483A"
                    : st === "Low stock"
                    ? "#D98324"
                    : "#2D5A4A";
                return (
                  <div key={item._id} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold text-[#1F2A33] truncate max-w-[70%]">
                        {item.itemName}
                      </span>
                      <span className="font-mono tabular-nums text-[#52606D]">
                        {item.availableQuantity} {item.unit}
                      </span>
                    </div>
                    <div className="h-3 rounded-full bg-[#F4EFE4] overflow-hidden">
                      <div
                        style={{ width: `${pct}%`, backgroundColor: barColor }}
                        className="h-full rounded-full"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Category Donut Chart */}
          <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#1F2A33]">Items by Category</h2>
            <div className="flex flex-col sm:flex-row items-center gap-6">
              <div className="relative w-32 h-32 shrink-0">
                <svg viewBox="0 0 130 130" className="w-full h-full -rotate-90">
                  {categoryBreakdown.map((seg) => {
                    const segLen = (seg.count / (inventory.length || 1)) * circumference;
                    const dashArray = `${segLen} ${circumference - segLen}`;
                    const dashOffset = -offsetAcc;
                    offsetAcc += segLen;
                    return (
                      <circle
                        key={seg.cat}
                        cx="65"
                        cy="65"
                        r={radius}
                        fill="transparent"
                        stroke={seg.color}
                        strokeWidth="18"
                        strokeDasharray={dashArray}
                        strokeDashoffset={dashOffset}
                      />
                    );
                  })}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-bold tabular-nums">{inventory.length}</span>
                  <span className="text-[10px] text-[#52606D]">Items</span>
                </div>
              </div>
              <ul className="flex-1 w-full space-y-1.5 text-xs">
                {categoryBreakdown.map((seg) => (
                  <li key={seg.cat} className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span
                        className="w-2.5 h-2.5 rounded-sm"
                        style={{ backgroundColor: seg.color }}
                      />
                      <span className="font-semibold">{seg.cat}</span>
                    </span>
                    <span className="font-mono tabular-nums text-[#52606D]">
                      {seg.count} ({seg.pct}%)
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Stock-In vs Stock-Out Line Chart */}
          <section className="lg:col-span-12 bg-white rounded-2xl border border-[#E5DEC9] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-[#1F2A33]">
                Stock-In vs Stock-Out Trend (Recent Days)
              </h2>
              <div className="flex items-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#2D5A4A]">
                  <span className="w-3 h-1 bg-[#2D5A4A] inline-block" /> Stock In (IN)
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#D98324]">
                  <span className="w-3 h-1 bg-[#D98324] inline-block" /> Stock Out (OUT)
                </span>
              </div>
            </div>

            {(() => {
              const maxFlow = Math.max(
                ...stockInVsOut.flatMap((d) => [d.inQty, d.outQty]),
                20
              );
              const w = 640;
              const h = 180;
              const padX = 40;
              const padY = 20;
              const stepX = (w - padX * 2) / Math.max(1, stockInVsOut.length - 1);
              const toY = (val: number) => h - padY - (val / maxFlow) * (h - padY * 2);

              const inPoints = stockInVsOut
                .map((d, idx) => `${padX + idx * stepX},${toY(d.inQty)}`)
                .join(" ");
              const outPoints = stockInVsOut
                .map((d, idx) => `${padX + idx * stepX},${toY(d.outQty)}`)
                .join(" ");

              return (
                <div className="overflow-x-auto">
                  <svg viewBox={`0 0 ${w} ${h + 24}`} className="w-full min-w-[460px] h-52">
                    <line x1={padX} y1={h - padY} x2={w - padX} y2={h - padY} stroke="#E5DEC9" />
                    <polyline fill="none" stroke="#2D5A4A" strokeWidth="3" points={inPoints} />
                    <polyline fill="none" stroke="#D98324" strokeWidth="3" points={outPoints} />
                    {stockInVsOut.map((d, idx) => {
                      const x = padX + idx * stepX;
                      return (
                        <g key={d.label}>
                          <circle cx={x} cy={toY(d.inQty)} r="4.5" fill="#2D5A4A" />
                          <circle cx={x} cy={toY(d.outQty)} r="4.5" fill="#D98324" />
                          <text
                            x={x}
                            y={h + 14}
                            textAnchor="middle"
                            fontSize="11"
                            fill="#52606D"
                          >
                            {d.label}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              );
            })()}
          </section>
        </div>
      )}

      {/* Add Stock Modal */}
      <Modal
        isOpen={Boolean(addStockItem)}
        onClose={() => setAddStockItem(null)}
        title={`Add Stock: ${addStockItem?.itemName || ""}`}
      >
        <form onSubmit={handleConfirmAddStock} className="space-y-4">
          <div>
            <label htmlFor="add-qty" className="block text-xs font-semibold text-[#1F2A33]">
              Quantity to Add ({addStockItem?.unit}) *
            </label>
            <input
              id="add-qty"
              type="number"
              min={1}
              required
              value={addQty}
              onChange={(e) => setAddQty(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="add-reason" className="block text-xs font-semibold text-[#1F2A33]">
              Source / Reference Note
            </label>
            <input
              id="add-reason"
              type="text"
              value={addReason}
              onChange={(e) => setAddReason(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAddStockItem(null)}
              className="px-4 py-2 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
            >
              Add Stock
            </button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={Boolean(adjustItem)}
        onClose={() => setAdjustItem(null)}
        title={`Adjust Stock: ${adjustItem?.itemName || ""}`}
        subtitle={`Current available: ${adjustItem?.availableQuantity || 0} ${adjustItem?.unit || ""}`}
      >
        <form onSubmit={handleConfirmAdjust} className="space-y-4">
          <div>
            <label htmlFor="adj-delta" className="block text-xs font-semibold text-[#1F2A33]">
              Adjustment Delta (use negative number for spoilage/damage) *
            </label>
            <input
              id="adj-delta"
              type="number"
              required
              value={adjustDelta}
              onChange={(e) => setAdjustDelta(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] tabular-nums"
            />
          </div>
          <div>
            <label htmlFor="adj-reason" className="block text-xs font-semibold text-[#1F2A33]">
              Audit Reason *
            </label>
            <input
              id="adj-reason"
              type="text"
              required
              value={adjustReason}
              onChange={(e) => setAdjustReason(e.target.value)}
              placeholder="e.g., Damaged packaging during monsoon transit"
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setAdjustItem(null)}
              className="px-4 py-2 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#D98324] text-white text-sm font-semibold"
            >
              Record Adjustment
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Item Modal */}
      <Modal
        isOpen={Boolean(editItem)}
        onClose={() => setEditItem(null)}
        title={`Edit ${editItem?.itemName || "Item"}`}
      >
        <form onSubmit={handleConfirmEdit} className="space-y-4">
          <div>
            <label htmlFor="ed-name" className="block text-xs font-semibold text-[#1F2A33]">
              Item Name
            </label>
            <input
              id="ed-name"
              type="text"
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="ed-cat" className="block text-xs font-semibold text-[#1F2A33]">
                Category
              </label>
              <select
                id="ed-cat"
                value={editCat}
                onChange={(e) => setEditCat(e.target.value as InventoryCategory)}
                className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                {INVENTORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ed-unit" className="block text-xs font-semibold text-[#1F2A33]">
                Unit
              </label>
              <input
                id="ed-unit"
                type="text"
                value={editUnit}
                onChange={(e) => setEditUnit(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs"
              />
            </div>
            <div>
              <label htmlFor="ed-reord" className="block text-xs font-semibold text-[#1F2A33]">
                Reorder Level
              </label>
              <input
                id="ed-reord"
                type="number"
                min={1}
                value={editReorder}
                onChange={(e) => setEditReorder(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ed-exp" className="block text-xs font-semibold text-[#1F2A33]">
                Expiry Date (optional)
              </label>
              <input
                id="ed-exp"
                type="date"
                value={editExpiry}
                onChange={(e) => setEditExpiry(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs"
              />
            </div>
            <div>
              <label htmlFor="ed-ctr" className="block text-xs font-semibold text-[#1F2A33]">
                Storage Center
              </label>
              <select
                id="ed-ctr"
                value={editCenterId}
                onChange={(e) => setEditCenterId(e.target.value)}
                className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                {collectionCenters.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="ed-camp" className="block text-xs font-semibold text-[#1F2A33]">
              Reserved Campaign (optional)
            </label>
            <select
              id="ed-camp"
              value={editCampaignId}
              onChange={(e) => setEditCampaignId(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
            >
              <option value="">General Reserve (No specific campaign)</option>
              {campaigns.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditItem(null)}
              className="px-4 py-2 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
            >
              Save Changes
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Inventory Item?"
        subtitle={deleteTarget?.itemName}
      >
        <div className="space-y-4">
          <p className="text-sm text-[#52606D]">
            Are you sure you want to remove <strong>{deleteTarget?.itemName}</strong> from the
            active inventory list? Historical movement records will remain in the audit log.
          </p>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setDeleteTarget(null)}
              className="px-4 py-2 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={async () => {
                if (deleteTarget) await removeInventoryItem(deleteTarget._id);
                setDeleteTarget(null);
              }}
              className="px-5 py-2 rounded-xl bg-[#B5483A] text-white text-sm font-semibold"
            >
              Confirm Delete
            </button>
          </div>
        </div>
      </Modal>

      {/* Create Item Modal */}
      <Modal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add New Inventory Item"
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label htmlFor="new-name" className="block text-xs font-semibold text-[#1F2A33]">
              Item Name *
            </label>
            <input
              id="new-name"
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g., Electrolyte ORS Sachets"
              className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] text-sm"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="new-cat" className="block text-xs font-semibold text-[#1F2A33]">
                Category
              </label>
              <select
                id="new-cat"
                value={newCat}
                onChange={(e) => setNewCat(e.target.value as InventoryCategory)}
                className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                {INVENTORY_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-unit" className="block text-xs font-semibold text-[#1F2A33]">
                Unit
              </label>
              <select
                id="new-unit"
                value={newUnit}
                onChange={(e) => setNewUnit(e.target.value)}
                className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                <option value="packs">packs</option>
                <option value="kg">kg</option>
                <option value="litres">litres</option>
                <option value="pieces">pieces</option>
              </select>
            </div>
            <div>
              <label htmlFor="new-qty" className="block text-xs font-semibold text-[#1F2A33]">
                Initial Qty
              </label>
              <input
                id="new-qty"
                type="number"
                min={0}
                value={newQty}
                onChange={(e) => setNewQty(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs tabular-nums"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-reord" className="block text-xs font-semibold text-[#1F2A33]">
                Reorder Level
              </label>
              <input
                id="new-reord"
                type="number"
                min={1}
                value={newReorder}
                onChange={(e) => setNewReorder(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="new-exp" className="block text-xs font-semibold text-[#1F2A33]">
                Expiry Date (Optional)
              </label>
              <input
                id="new-exp"
                type="date"
                value={newExpiry}
                onChange={(e) => setNewExpiry(e.target.value)}
                className="mt-1 w-full px-3 py-2.5 rounded-xl border border-[#D8D0BC] text-xs"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="new-ctr" className="block text-xs font-semibold text-[#1F2A33]">
                Storage Location
              </label>
              <select
                id="new-ctr"
                value={newCenterId}
                onChange={(e) => setNewCenterId(e.target.value)}
                className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                {collectionCenters.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="new-camp" className="block text-xs font-semibold text-[#1F2A33]">
                Campaign Reserve
              </label>
              <select
                id="new-camp"
                value={newCampaignId}
                onChange={(e) => setNewCampaignId(e.target.value)}
                className="mt-1 w-full px-2.5 py-2.5 rounded-xl border border-[#D8D0BC] text-xs bg-white"
              >
                <option value="">General Reserve</option>
                {campaigns.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setCreateOpen(false)}
              className="px-4 py-2 rounded-xl border border-[#D8D0BC] text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold"
            >
              Create Item
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

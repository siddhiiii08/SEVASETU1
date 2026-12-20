import React, { useMemo } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  ClipboardList,
  Clock,
  Gift,
  Boxes,
  Truck,
  PackageCheck,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { StatCard } from "../../components/StatCard";
import { StatusBadge } from "../../components/StatusBadge";
import { usePortal } from "../../context/PortalContext";
import { formatDateTime } from "../../utils/formatters";

const RESOURCE_COLORS: Record<string, string> = {
  Food: "#2D5A4A",
  "Drinking Water": "#2563EB",
  Medicines: "#B5483A",
  Clothing: "#D98324",
  Blankets: "#6D4C3D",
  Other: "#64748B",
};

export const AdminDashboard: React.FC = () => {
  const { users, requests, donations, inventory, volunteers, distributions, beneficiaries } =
    usePortal();

  const pendingRequests = requests.filter((r) => r.status === "Pending").length;
  const totalAvailableStock = inventory.reduce((sum, i) => sum + i.availableQuantity, 0);
  const completedDeliveries = distributions.filter((d) => d.deliveryStatus === "Delivered").length;
  const lowStockItems = inventory.filter((i) => i.availableQuantity <= i.lowStockThreshold);

  // Weekly requests bar data (4 recent weeks ending Dec 2026)
  const weeklyData = useMemo(() => {
    const base = [
      { label: "Wk 1 (Nov)", count: 6 },
      { label: "Wk 2 (Nov)", count: 9 },
      { label: "Wk 3 (Dec)", count: 11 },
      { label: "This Week", count: requests.filter((r) => r.requestDate >= "2026-12-08").length },
    ];
    return base;
  }, [requests]);

  const maxWeekCount = Math.max(...weeklyData.map((w) => w.count), 1);

  // Resource distribution donut data
  const resourceBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    requests.forEach((r) => {
      counts[r.resourceType] = (counts[r.resourceType] || 0) + 1;
    });
    const total = requests.length || 1;
    return Object.entries(counts)
      .map(([type, count]) => ({
        type,
        count,
        pct: Math.round((count / total) * 100),
        color: RESOURCE_COLORS[type] || "#64748B",
      }))
      .sort((a, b) => b.count - a.count);
  }, [requests]);

  // SVG Donut geometry
  const radius = 56;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <DashboardLayout
      title="Administrator Overview"
      subtitle="Monitor requests, relief stock levels, donor pledges, and volunteer deliveries across Belagavi."
      action={
        <Link
          to="/admin/allocate"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
        >
          <span>Allocate Resources</span>
        </Link>
      }
    >
      {/* 7 Summary Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3.5">
        <StatCard label="Total Users" value={users.length} icon={<Users className="w-4 h-4" />} />
        <StatCard
          label="Total Requests"
          value={requests.length}
          icon={<ClipboardList className="w-4 h-4" />}
        />
        <StatCard
          label="Pending Requests"
          value={pendingRequests}
          tone="marigold"
          icon={<Clock className="w-4 h-4 text-[#D98324]" />}
        />
        <StatCard label="Total Donations" value={donations.length} icon={<Gift className="w-4 h-4" />} />
        <StatCard
          label="Available Stock"
          value={totalAvailableStock}
          tone="forest"
          icon={<Boxes className="w-4 h-4" />}
        />
        <StatCard
          label="Active Volunteers"
          value={volunteers.length}
          icon={<Truck className="w-4 h-4" />}
        />
        <StatCard
          label="Deliveries Done"
          value={completedDeliveries}
          tone="forest"
          icon={<PackageCheck className="w-4 h-4" />}
        />
      </div>

      {/* Low Stock Alert */}
      {lowStockItems.length > 0 && (
        <div
          role="region"
          aria-label="Low stock alerts"
          className="rounded-2xl border border-[#B5483A]/35 bg-[#FCECE9] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        >
          <div className="flex items-start gap-3.5">
            <AlertTriangle className="w-6 h-6 text-[#B5483A] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-[#7A271D]">
                Low Stock Alert ({lowStockItems.length} items below safety threshold)
              </h2>
              <p className="text-sm text-[#8E2F23] mt-0.5">
                {lowStockItems
                  .map((i) => `${i.itemName} (${i.availableQuantity} ${i.unit} left)`)
                  .join(" · ")}
              </p>
            </div>
          </div>
          <Link
            to="/admin/inventory"
            className="px-4 py-2.5 rounded-xl bg-[#B5483A] text-white text-sm font-semibold hover:bg-[#993B2F] whitespace-nowrap shrink-0 self-start sm:self-center"
          >
            Restock Inventory
          </Link>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Bar Chart: Requests per Week */}
        <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E5DEC9] p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-[#1F2A33]">Requests per Week</h2>
              <p className="text-xs text-[#52606D]">Weekly intake volume across Belagavi wards</p>
            </div>
            <span className="text-xs font-mono text-[#52606D] tabular-nums">
              Total: {requests.length} active records
            </span>
          </div>

          <div className="h-56 flex items-end justify-between gap-4 pt-4 px-2 border-b border-[#EFE9D8]">
            {weeklyData.map((bar) => {
              const heightPct = Math.max(12, Math.round((bar.count / maxWeekCount) * 100));
              return (
                <div key={bar.label} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                  <span className="text-sm font-bold font-mono tabular-nums text-[#1F2A33]">
                    {bar.count}
                  </span>
                  <div className="w-full max-w-[64px] bg-[#F4EFE4] rounded-t-xl h-40 flex items-end overflow-hidden">
                    <div
                      style={{ height: `${heightPct}%` }}
                      className="w-full bg-[#2D5A4A] rounded-t-xl transition-all duration-300"
                    />
                  </div>
                  <span className="text-xs font-medium text-[#52606D] pb-2 text-center">
                    {bar.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Donut Chart: Requests by Resource Type */}
        <section className="lg:col-span-5 bg-white rounded-2xl border border-[#E5DEC9] p-6">
          <h2 className="text-lg font-bold text-[#1F2A33]">Requests by Resource Type</h2>
          <p className="text-xs text-[#52606D] mb-5">Distribution across essential categories</p>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative w-36 h-36 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" role="img" aria-label="Requests by resource type chart">
                {resourceBreakdown.map((seg) => {
                  const segLength = (seg.count / (requests.length || 1)) * circumference;
                  const dashArray = `${segLength} ${circumference - segLength}`;
                  const dashOffset = -cumulativeOffset;
                  cumulativeOffset += segLength;
                  return (
                    <circle
                      key={seg.type}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="transparent"
                      stroke={seg.color}
                      strokeWidth="20"
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-bold text-[#1F2A33] tabular-nums">
                  {requests.length}
                </span>
                <span className="text-[11px] text-[#52606D]">Requests</span>
              </div>
            </div>

            <ul className="flex-1 w-full space-y-2 text-sm">
              {resourceBreakdown.map((seg) => (
                <li key={seg.type} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: seg.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-[#1F2A33] font-medium">{seg.type}</span>
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#52606D] shrink-0">
                    {seg.count} ({seg.pct}%)
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Recent Activity Feed */}
      <section className="bg-white rounded-2xl border border-[#E5DEC9] p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-[#1F2A33]">Recent Portal Activity</h2>
          <Link
            to="/admin/requests"
            className="text-sm font-semibold text-[#2D5A4A] hover:underline inline-flex items-center gap-1"
          >
            <span>Review all requests</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="divide-y divide-[#EFE9D8]">
          {requests.slice(0, 6).map((req) => {
            const ben = beneficiaries.find((b) => b._id === req.beneficiaryId);
            return (
              <div
                key={req._id}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#1F2A33]">
                    <span className="font-mono text-[#2D5A4A] mr-2">{req._id}</span>
                    {ben?.beneficiaryName || "Beneficiary"} requested{" "}
                    <span className="tabular-nums">{req.quantity}</span> {req.resourceType}
                  </p>
                  <p className="text-xs text-[#52606D] mt-0.5 truncate">
                    {req.location} · {formatDateTime(req.requestDate)}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {req.urgency === "Urgent" && <StatusBadge status="Urgent" />}
                  <StatusBadge status={req.status} />
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </DashboardLayout>
  );
};

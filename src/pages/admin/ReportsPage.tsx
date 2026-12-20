import React, { useMemo, useState } from "react";
import { Download, Printer } from "lucide-react";
import { DashboardLayout } from "../../layouts/DashboardLayout";
import { usePortal } from "../../context/PortalContext";
import { BENEFICIARY_TYPES, exportRowsToCsv } from "../../utils/formatters";

export const ReportsPage: React.FC = () => {
  const { campaigns, inventory, requests, donations, distributions, beneficiaries, showToast } =
    usePortal();
  const [reportTab, setReportTab] = useState<"campaign" | "item" | "area" | "type">("campaign");

  // 1. Per-Campaign Report
  const campaignReport = useMemo(() => {
    return campaigns.map((camp) => {
      const targetUnits = camp.neededItems.reduce((s, i) => s + i.targetQuantity, 0);
      const receivedUnits = camp.neededItems.reduce((s, i) => s + i.receivedQuantity, 0);
      const linkedReqIds = new Set(
        requests.filter((r) => r.campaignId === camp._id).map((r) => r._id)
      );
      const distributedUnits = distributions
        .filter((d) => linkedReqIds.has(d.requestId))
        .reduce((s, d) => s + d.quantity, 0);
      const remainingUnits = Math.max(0, receivedUnits - distributedUnits);
      const donorCount = donations.filter((d) => d.campaignId === camp._id).length;

      return {
        id: camp._id,
        title: camp.title,
        area: camp.area,
        targetUnits,
        receivedUnits,
        distributedUnits,
        remainingUnits,
        donorCount,
      };
    });
  }, [campaigns, requests, distributions, donations]);

  // 2. Per-Item Report
  const itemReport = useMemo(() => {
    return inventory.map((item) => ({
      id: item._id,
      name: item.itemName,
      category: item.category,
      unit: item.unit,
      available: item.availableQuantity,
      allocated: item.allocatedQuantity,
      center: item.storageLocation,
    }));
  }, [inventory]);

  // 3. Per-Area Report
  const areaReport = useMemo(() => {
    const areaMap: Record<
      string,
      { area: string; requestsCount: number; unitsRequested: number; deliveredCount: number }
    > = {};

    requests.forEach((r) => {
      const parts = r.location.split(",").map((p) => p.trim());
      const areaKey = parts.length >= 2 ? parts.slice(-2).join(", ") : r.location;
      if (!areaMap[areaKey]) {
        areaMap[areaKey] = {
          area: areaKey,
          requestsCount: 0,
          unitsRequested: 0,
          deliveredCount: 0,
        };
      }
      areaMap[areaKey].requestsCount += 1;
      areaMap[areaKey].unitsRequested += r.quantity;
      if (r.status === "Delivered") areaMap[areaKey].deliveredCount += 1;
    });

    return Object.values(areaMap).sort((a, b) => b.requestsCount - a.requestsCount);
  }, [requests]);

  // 4. Per Beneficiary Type Report
  const beneficiaryTypeReport = useMemo(() => {
    return BENEFICIARY_TYPES.map((type) => {
      const matchingBens = beneficiaries.filter((b) => b.beneficiaryType === type);
      const benIds = new Set(matchingBens.map((b) => b._id));
      const typeRequests = requests.filter((r) => benIds.has(r.beneficiaryId));
      const deliveredReqs = typeRequests.filter((r) => r.status === "Delivered");
      const unitsRequested = typeRequests.reduce((s, r) => s + r.quantity, 0);
      const unitsDelivered = deliveredReqs.reduce((s, r) => s + r.quantity, 0);
      const peopleServed = typeRequests.reduce((s, r) => s + (r.peopleToServe || 1), 0);

      return {
        type,
        beneficiaryCount: matchingBens.length,
        requestsCount: typeRequests.length,
        deliveredCount: deliveredReqs.length,
        unitsRequested,
        unitsDelivered,
        peopleServed,
      };
    });
  }, [beneficiaries, requests]);

  const handleExportCsv = () => {
    if (reportTab === "campaign") {
      exportRowsToCsv(
        "sevasetu-campaign-report.csv",
        ["Campaign ID", "Title", "Area", "Target", "Received", "Distributed", "Remaining", "Donations"],
        campaignReport.map((c) => [
          c.id,
          c.title,
          c.area,
          c.targetUnits,
          c.receivedUnits,
          c.distributedUnits,
          c.remainingUnits,
          c.donorCount,
        ])
      );
    } else if (reportTab === "item") {
      exportRowsToCsv(
        "sevasetu-item-report.csv",
        ["Item ID", "Item Name", "Category", "Unit", "Available", "Allocated", "Storage Center"],
        itemReport.map((i) => [
          i.id,
          i.name,
          i.category,
          i.unit,
          i.available,
          i.allocated,
          i.center,
        ])
      );
    } else if (reportTab === "area") {
      exportRowsToCsv(
        "sevasetu-area-report.csv",
        ["Area / Taluk", "Total Requests", "Units Requested", "Delivered Requests"],
        areaReport.map((a) => [
          a.area,
          a.requestsCount,
          a.unitsRequested,
          a.deliveredCount,
        ])
      );
    } else {
      exportRowsToCsv(
        "sevasetu-beneficiary-type-report.csv",
        [
          "Beneficiary Type",
          "Registered Profiles",
          "Requests",
          "Delivered Requests",
          "Units Requested",
          "Units Delivered",
          "People Served",
        ],
        beneficiaryTypeReport.map((t) => [
          t.type,
          t.beneficiaryCount,
          t.requestsCount,
          t.deliveredCount,
          t.unitsRequested,
          t.unitsDelivered,
          t.peopleServed,
        ])
      );
    }
    showToast("success", "CSV report downloaded");
  };

  return (
    <DashboardLayout
      title="Analytics & Relief Reports"
      subtitle="Audit per-campaign stock progress, per-item balances, per-area coverage, and delivery totals by beneficiary category."
      action={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#D8D0BC] bg-white text-sm font-semibold hover:bg-[#FBF7F0]"
          >
            <Printer className="w-4 h-4 text-[#2D5A4A]" aria-hidden="true" />
            <span>Print / PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2D5A4A] text-white text-sm font-semibold hover:bg-[#214438] whitespace-nowrap"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>
      }
    >
      {/* Report Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-white border border-[#E5DEC9] rounded-xl">
        {(
          [
            { key: "campaign", label: "Per-Campaign" },
            { key: "type", label: "Per Beneficiary Type" },
            { key: "item", label: "Per-Item Stock" },
            { key: "area", label: "Per-Area Coverage" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setReportTab(tab.key)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold transition-colors ${
              reportTab === tab.key
                ? "bg-[#2D5A4A] text-white"
                : "text-[#52606D] hover:text-[#1F2A33]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {reportTab === "campaign" && (
        <section className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFE9D8]">
            <h2 className="text-xl font-bold text-[#1F2A33]">
              Per-Campaign Summary (Received vs Distributed vs Remaining)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FBF7F0] border-b border-[#E5DEC9] text-xs font-semibold text-[#52606D]">
                  <th className="px-5 py-3.5">Campaign</th>
                  <th className="px-5 py-3.5 text-right">Target</th>
                  <th className="px-5 py-3.5 text-right">Received</th>
                  <th className="px-5 py-3.5 text-right">Distributed</th>
                  <th className="px-5 py-3.5 text-right">Remaining</th>
                  <th className="px-5 py-3.5 text-right">Pledges</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9D8] text-sm">
                {campaignReport.map((c) => (
                  <tr key={c.id} className="hover:bg-[#FBF7F0]/60">
                    <td className="px-5 py-4">
                      <p className="font-semibold text-[#1F2A33]">{c.title}</p>
                      <p className="text-xs text-[#52606D]">{c.area}</p>
                    </td>
                    <td className="px-5 py-4 text-right font-mono tabular-nums">{c.targetUnits}</td>
                    <td className="px-5 py-4 text-right font-mono tabular-nums font-semibold text-[#2D5A4A]">
                      {c.receivedUnits}
                    </td>
                    <td className="px-5 py-4 text-right font-mono tabular-nums">
                      {c.distributedUnits}
                    </td>
                    <td className="px-5 py-4 text-right font-mono tabular-nums font-bold text-[#D98324]">
                      {c.remainingUnits}
                    </td>
                    <td className="px-5 py-4 text-right font-mono tabular-nums">{c.donorCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {reportTab === "type" && (
        <section className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFE9D8]">
            <h2 className="text-xl font-bold text-[#1F2A33]">
              Requests & Items Delivered per Beneficiary Type
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FBF7F0] border-b border-[#E5DEC9] text-xs font-semibold text-[#52606D]">
                  <th className="px-5 py-3.5">Beneficiary Category</th>
                  <th className="px-5 py-3.5 text-right">Profiles</th>
                  <th className="px-5 py-3.5 text-right">Requests</th>
                  <th className="px-5 py-3.5 text-right">Delivered Req.</th>
                  <th className="px-5 py-3.5 text-right">Units Requested</th>
                  <th className="px-5 py-3.5 text-right">Units Delivered</th>
                  <th className="px-5 py-3.5 text-right">People Covered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9D8] text-sm tabular-nums">
                {beneficiaryTypeReport.map((row) => (
                  <tr key={row.type} className="hover:bg-[#FBF7F0]/60">
                    <td className="px-5 py-4 font-bold text-[#1F2A33]">{row.type}</td>
                    <td className="px-5 py-4 text-right font-mono">{row.beneficiaryCount}</td>
                    <td className="px-5 py-4 text-right font-mono">{row.requestsCount}</td>
                    <td className="px-5 py-4 text-right font-mono font-semibold text-[#2D5A4A]">
                      {row.deliveredCount}
                    </td>
                    <td className="px-5 py-4 text-right font-mono">{row.unitsRequested}</td>
                    <td className="px-5 py-4 text-right font-mono font-bold text-[#2D5A4A]">
                      {row.unitsDelivered}
                    </td>
                    <td className="px-5 py-4 text-right font-mono text-[#D98324] font-bold">
                      {row.peopleServed}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {reportTab === "item" && (
        <section className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFE9D8]">
            <h2 className="text-xl font-bold text-[#1F2A33]">Per-Item Stock Report</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FBF7F0] border-b border-[#E5DEC9] text-xs font-semibold text-[#52606D]">
                  <th className="px-5 py-3.5">Item</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Center</th>
                  <th className="px-5 py-3.5 text-right">Available</th>
                  <th className="px-5 py-3.5 text-right">Allocated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9D8] text-sm">
                {itemReport.map((i) => (
                  <tr key={i.id} className="hover:bg-[#FBF7F0]/60">
                    <td className="px-5 py-3.5 font-semibold text-[#1F2A33]">{i.name}</td>
                    <td className="px-5 py-3.5 text-xs">{i.category}</td>
                    <td className="px-5 py-3.5 text-xs text-[#52606D]">{i.center}</td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-[#2D5A4A]">
                      {i.available} {i.unit}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                      {i.allocated} {i.unit}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {reportTab === "area" && (
        <section className="bg-white rounded-2xl border border-[#E5DEC9] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFE9D8]">
            <h2 className="text-xl font-bold text-[#1F2A33]">Per-Area Coverage Report</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FBF7F0] border-b border-[#E5DEC9] text-xs font-semibold text-[#52606D]">
                  <th className="px-5 py-3.5">Locality / Taluk</th>
                  <th className="px-5 py-3.5 text-right">Requests</th>
                  <th className="px-5 py-3.5 text-right">Units Requested</th>
                  <th className="px-5 py-3.5 text-right">Delivered</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFE9D8] text-sm">
                {areaReport.map((a) => (
                  <tr key={a.area} className="hover:bg-[#FBF7F0]/60">
                    <td className="px-5 py-3.5 font-semibold text-[#1F2A33]">{a.area}</td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                      {a.requestsCount}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums">
                      {a.unitsRequested}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono tabular-nums font-bold text-[#2D5A4A]">
                      {a.deliveredCount}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </DashboardLayout>
  );
};
